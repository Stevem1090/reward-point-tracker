import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { DashboardPhoto } from '@/utils/dashboardPhotos';

export default function DashboardPhotoTile({ photo, preview }: { photo: DashboardPhoto; preview?: string }) {
  const query = useQuery({
    queryKey: ['dashboard-photo', photo.path],
    enabled: !preview,
    staleTime: 40 * 60 * 1000,
    refetchInterval: 40 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from('dashboard-images').createSignedUrl(photo.path, 3600);
      if (error) throw error;
      return data.signedUrl;
    },
  });
  const url = preview || query.data;
  return (
    <div className="dashboard-tile-card relative min-h-[148px] min-w-0 overflow-hidden rounded-lg border bg-card shadow-sm sm:min-h-[190px]">
      {url ? <img src={url} alt={photo.name} className="absolute inset-0 h-full w-full object-cover" /> :
        <div className="flex h-full min-h-[148px] items-center justify-center p-4 text-sm text-muted-foreground">
          {query.isError ? <button className="min-h-11" onClick={() => void query.refetch()}>Photo unavailable · Retry</button> : 'Loading photo…'}
        </div>}
    </div>
  );
}