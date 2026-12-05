import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { HouseholdSettings } from '@/components/meals/HouseholdSettings';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { WeekSelector } from '@/components/meals/WeekSelector';
import { MealPlanView } from '@/components/meals/MealPlanView';
import { ShoppingListView } from '@/components/meals/ShoppingListView';
import { RecipeLibrary } from '@/components/meals/RecipeLibrary';
import { MealPlanHistory } from '@/components/meals/MealPlanHistory';
import { getWeekStartDate } from '@/utils/getWeekBounds';
import { addWeeks } from 'date-fns';
import { Settings } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

export default function MealPlanningPage() {
  const [selectedWeek, setSelectedWeek] = useState<'this' | 'next'>('this');
  
  const weekStartDate = selectedWeek === 'this' 
    ? getWeekStartDate() 
    : getWeekStartDate(addWeeks(new Date(), 1));

  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'family' ? 'plan' : params.get('tab') || 'plan';
  const [settingsOpen, setSettingsOpen] = useState(params.get('tab') === 'family');
  const closeSettings = (open: boolean) => {
    setSettingsOpen(open);
    if (!open && params.get('tab') === 'family') setTab('plan');
  };
  const setTab = (t: string) => setParams((p) => { p.set('tab', t); return p; }, { replace: true });

  return (
    <div className="container mx-auto p-4 md:p-6 max-w-4xl overflow-x-hidden">
      <div className="mb-6">
        <div className="flex min-w-0 items-center justify-between gap-2 mb-2">
          <h1 className="text-3xl font-bold min-w-0">Meal Planning</h1>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" className="h-11 w-11 shrink-0" aria-label="Family meal settings" onClick={() => setSettingsOpen(true)}>
                <Settings className="h-5 w-5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Family meal settings</TooltipContent>
          </Tooltip>
        </div>
        <p className="text-muted-foreground">
          Plan your family meals for the week
        </p>
      </div>

      <Tabs value={tab} onValueChange={setTab} className="w-full min-w-0">
        <TabsList className="grid w-full grid-cols-4 text-xs md:text-sm">
          <TabsTrigger value="plan">Plan</TabsTrigger>
          <TabsTrigger value="shopping">Shopping</TabsTrigger>
          <TabsTrigger value="recipes">Recipes</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>

        <TabsContent value="plan" className="mt-6 space-y-4">
          <WeekSelector 
            selectedWeek={selectedWeek} 
            onWeekChange={setSelectedWeek} 
          />
          <MealPlanView weekStartDate={weekStartDate} onOpenSetup={() => setSettingsOpen(true)} />
        </TabsContent>

        <TabsContent value="shopping" className="mt-6">
          <ShoppingListView weekStartDate={weekStartDate} />
        </TabsContent>

        <TabsContent value="recipes" className="mt-6 overflow-hidden">
          <RecipeLibrary />
        </TabsContent>

        <TabsContent value="history" className="mt-6">
          <MealPlanHistory />
        </TabsContent>

      </Tabs>
      <Sheet open={settingsOpen} onOpenChange={closeSettings}>
        <SheetContent className="w-full sm:max-w-xl min-w-0 overflow-y-auto overflow-x-hidden p-4 sm:p-6 [&>button]:h-11 [&>button]:w-11 [&>button]:flex [&>button]:items-center [&>button]:justify-center">
          <SheetHeader className="mb-6 pr-12 text-left">
            <SheetTitle>Family meal settings</SheetTitle>
            <SheetDescription>Household habits, food preferences and your usual week</SheetDescription>
          </SheetHeader>
          <HouseholdSettings />
        </SheetContent>
      </Sheet>
    </div>
  );
}
