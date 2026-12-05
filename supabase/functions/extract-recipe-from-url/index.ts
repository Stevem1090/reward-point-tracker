import { geminiJson, geminiErrorResponse, GEMINI_LITE_MODEL } from "../_shared/gemini.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { getCaller } from "../_shared/auth.ts";
import { safeFetch } from "../_shared/safeUrl.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SYSTEM_PROMPT = `You are a recipe extraction assistant. Extract recipe details from the provided HTML content.

STEP RULES (CRITICAL):
- Extract ALL steps from the recipe - do not skip any
- Use the EXACT wording from the recipe - do not paraphrase or rewrite
- If the recipe has more than 8 steps, combine ONLY where it makes logical sense (e.g., two very short related actions)
- Never drop important cooking instructions to meet a step limit
- Preserve cooking times, temperatures, and techniques exactly as written
- If steps are numbered in the original, respect that structure
- Keep step instructions clear and actionable

INGREDIENT RULES (CRITICAL):
- Extract ingredients EXACTLY as listed in the recipe
- Do NOT add, remove, or substitute any ingredients
- Convert measurements to UK metrics only (grams, ml, etc.)
- Format: { "quantity": "200", "unit": "g", "name": "chicken breast", "group": "For the chicken" }
- GROUPS: If the recipe splits ingredients under sub-headings (e.g. "For the sauce", "For the noodles", "To serve"), put that heading in "group" for every ingredient under it, keeping the original order and wording. If the same ingredient appears under two headings, keep both entries in their own groups. If there are no sub-headings, omit "group".

You MUST use the extract_recipe function to return your response. Do NOT include image_url - images are extracted separately.`;

// Extract potential recipe images from HTML before stripping tags
function extractRecipeImage(html: string, baseUrl: string): string | null {
  const head = html.slice(0, 300_000);
  const simplePatterns = [
    // Schema.org recipe image (JSON-LD)
    /"image"\s*:\s*"([^"]{1,1000})"/i,
    /"image"\s*:\s*\[\s*"([^"]{1,1000})"/i,
    // Open Graph image (commonly used for recipe cards)
    /<meta\s+property="og:image"\s+content="([^"]{1,1000})"/i,
    /<meta\s+content="([^"]{1,1000})"\s+property="og:image"/i,
    // Twitter card image
    /<meta\s+name="twitter:image"\s+content="([^"]{1,1000})"/i,
  ];

  const resolveCandidate = (raw: string): string | null => {
    if (!raw || raw.includes('placeholder') || raw.startsWith('data:')) return null;
    let imageUrl = raw;
    if (imageUrl.startsWith('/')) {
      try {
        const urlObj = new URL(baseUrl);
        imageUrl = `${urlObj.origin}${imageUrl}`;
      } catch {
        return null;
      }
    }
    return imageUrl.startsWith('http://') || imageUrl.startsWith('https://') ? imageUrl : null;
  };

  for (const pattern of simplePatterns) {
    const match = head.match(pattern);
    if (match?.[1]) {
      const candidate = resolveCandidate(match[1]);
      if (candidate) return candidate;
    }
  }

  // Linear-time scan of <img> tags to avoid backtracking on crafted HTML
  const imgTagRe = /<img\b[^>]{1,1000}>/gi;
  let tagMatch: RegExpExecArray | null;
  let inspected = 0;
  while ((tagMatch = imgTagRe.exec(head)) !== null && inspected < 200) {
    inspected++;
    const tag = tagMatch[0];
    const cls = tag.match(/\bclass="([^"]{0,300})"/i)?.[1] ?? "";
    if (!/\b(?:hero|featured|recipe|main|primary)\b/i.test(cls)) continue;
    const src = tag.match(/\bsrc="([^"]{1,1000})"/i)?.[1];
    if (src) {
      const candidate = resolveCandidate(src);
      if (candidate) return candidate;
    }
  }

  return null;
}

// Validate the extracted image URL exists
async function validateImageUrl(imageUrl: string): Promise<boolean> {
  try {
    const response = await safeFetch(imageUrl, { 
      method: 'HEAD',
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; RecipeBot/1.0)",
      },
      timeoutMs: 5_000,
    });
    const contentType = response.headers.get('content-type');
    return response.ok && (contentType?.startsWith('image/') ?? false);
  } catch {
    return false;
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    if (!(await getCaller(req))) {
      return new Response(
        JSON.stringify({ error: "Not signed in" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const { url, mealName } = await req.json();
    if (typeof url !== "string" || !url.trim() || url.length > 2048) {
      return new Response(
        JSON.stringify({ error: "Provide a valid recipe URL" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }
    const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");
    
    if (!GEMINI_API_KEY) {
      throw new Error("GEMINI_API_KEY is not configured");
    }

    // Fetch the webpage content
    let htmlContent = "";
    let extractedImageUrl: string | null = null;
    
    try {
      const pageResponse = await safeFetch(url, {
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; RecipeBot/1.0)",
          "Accept": "text/html,application/xhtml+xml",
        },
        timeoutMs: 10_000,
      });
      
      if (pageResponse.ok) {
        htmlContent = (await pageResponse.text()).slice(0, 1_000_000);
        
        // Extract real image URL BEFORE cleaning HTML
        extractedImageUrl = extractRecipeImage(htmlContent, url);
        console.log("Extracted image URL:", extractedImageUrl);
        
        // Clean HTML - remove scripts, styles, and limit size
        htmlContent = htmlContent
          .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
          .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
          .replace(/<nav[^>]*>[\s\S]*?<\/nav>/gi, "")
          .replace(/<footer[^>]*>[\s\S]*?<\/footer>/gi, "")
          .replace(/<header[^>]*>[\s\S]*?<\/header>/gi, "")
          .replace(/<aside[^>]*>[\s\S]*?<\/aside>/gi, "")
          .replace(/<!--[\s\S]*?-->/g, "")
          .replace(/<[^>]+>/g, " ")
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, 15000); // Limit content size
      }
    } catch (fetchError) {
      console.log("Could not fetch URL:", fetchError);
    }

    // If we couldn't fetch any HTML content, return extraction failure
    if (!htmlContent) {
      console.log("Could not fetch URL content - returning extraction failure");
      return new Response(
        JSON.stringify({ 
          extraction_failed: true,
          sourceUrl: url,
          error: "Unable to access recipe content from this URL"
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const userPrompt = `Extract the recipe for "${mealName}" from this webpage content:\n\n${htmlContent}`;

    const recipe = await geminiJson({
      system: SYSTEM_PROMPT,
      user: userPrompt,
      schema: {
          type: "object",
          properties: {
            name: { type: "string" },
            description: { type: "string" },
            servings: { type: "number" },
            estimated_cook_minutes: { type: "number" },
            ingredients: {
              type: "array",
              items: {
                type: "object",
                properties: { quantity: { type: "string" }, unit: { type: "string" }, name: { type: "string" }, group: { type: "string" } },
                required: ["quantity", "unit", "name"],
              },
            },
            steps: { type: "array", items: { type: "string" } },
          },
          required: ["name", "description", "servings", "ingredients", "steps"],
        },
    });

    // Add the real extracted image (validated) - not AI-generated
    if (extractedImageUrl) {
      const isValid = await validateImageUrl(extractedImageUrl);
      console.log("Image validation result:", isValid, "for URL:", extractedImageUrl);
      if (isValid) {
        recipe.image_url = extractedImageUrl;
      }
    }

    return new Response(
      JSON.stringify({ recipe, sourceUrl: url }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error extracting recipe:", error);
    return geminiErrorResponse(error, corsHeaders);
  }
});
