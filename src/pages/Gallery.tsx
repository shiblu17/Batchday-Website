import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, ImageIcon, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import Sponsors from "@/components/Sponsors";
import { RoyalPageHeader } from "@/components/AlponaBackdrop";

function useGalleryPhotos(page: number) {
  const LIMIT = 24;
  return useQuery({
    queryKey: ["gallery-photos", page],
    queryFn: async () => {
      try {
        const { data, error, count } = await supabase
          .from("gallery_photos")
          .select("*", { count: "exact" })
          .or("caption.is.null,caption.not.ilike.%[REEL]%")
          .not("caption", "ilike", "%[SLAM]%")
          .not("caption", "ilike", "%[CAPSULE]%")
          .not("url", "ilike", "%api.telegram.org%")
          .not("url", "ilike", "%.mp4%")
          .not("url", "ilike", "%.webm%")
          .order("created_at", { ascending: false })
          .range(0, page * LIMIT - 1);
        if (error) throw error;

        // Client-side guard: strictly ensure no reel, video, or data payload shows in photo gallery
        const cleanPhotos = (data || []).filter((item: any) => {
          const caption = item.caption || "";
          const urlLower = (item.url || "").toLowerCase();
          if (
            caption.startsWith("[REEL]") ||
            caption.startsWith("[SLAM]") ||
            caption.startsWith("[CAPSULE]") ||
            urlLower.startsWith("system://") ||
            !urlLower.startsWith("http")
          ) {
            return false;
          }
          if (
            urlLower.includes(".mp4") ||
            urlLower.includes(".webm") ||
            urlLower.includes("api.telegram.org") ||
            urlLower.includes("t.me")
          ) {
            return false;
          }
          return true;
        });

        return { data: cleanPhotos, count: count || cleanPhotos.length };
      } catch (err) {
        console.error("Supabase fetch error:", err);
        return { data: [], count: 0 };
      }
    },
    retry: false,
  });
}

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06 } },
};
const fadeUp = {
  hidden: { opacity: 0, y: 20, scale: 0.95 },
  show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.4 } },
};

export default function GalleryPage() {
  const [page, setPage] = useState(1);
  const [selectedPhoto, setSelectedPhoto] = useState<any>(null);
  const { data: queryData, isLoading } = useGalleryPhotos(page);
  const photos = queryData?.data || [];
  const totalCount = queryData?.count || 0;

  return (
    <div className="container py-8 md:py-12 pb-24 md:pb-12 px-4 min-h-screen">
      <motion.div 
        initial={{ opacity: 0, y: 20 }} 
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <RoyalPageHeader
          badge="JU-52 Memory Album"
          title="📸 Memory Gallery"
          subtitle="Favorite moments and campus memories of the 52nd Batch"
        />
        
        <div className="-mx-4 sm:-mx-8 md:-mx-0">
          <Sponsors type="gallery" />
        </div>
      </motion.div>

      {isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 mt-6">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="aspect-[4/5] rounded-2xl bg-muted/70 border border-border/50 animate-pulse"
            />
          ))}
        </div>
      ) : photos.length === 0 ? (
        <div className="text-center py-28 bg-card/70 rounded-[2.5rem] border-2 border-dashed border-border mt-8 mx-2">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="flex flex-col items-center"
          >
            <div className="w-24 h-24 bg-muted rounded-full flex items-center justify-center shadow-sm mb-6">
              <ImageIcon className="h-10 w-10 text-muted-foreground/60" />
            </div>
            <h3 className="font-serif text-2xl font-bold text-foreground">No memories uploaded yet!</h3>
            <p className="font-body text-muted-foreground text-sm mt-3 max-w-xs mx-auto">
              The 52nd Batch memory gallery is empty for now. Photos will appear here once uploaded by an admin.
            </p>
          </motion.div>
        </div>
      ) : (
        <>
          <motion.div
            variants={stagger}
            initial="hidden"
            animate="show"
            className="columns-2 sm:columns-3 gap-3 space-y-3"
          >
            {photos.map((photo) => (
              <motion.div
                key={photo.id}
                variants={fadeUp}
                whileHover={{ y: -4 }}
                onClick={() => setSelectedPhoto(photo)}
                className="break-inside-avoid rounded-xl overflow-hidden shadow-card group cursor-pointer"
              >
                <img
                  src={photo.url}
                  alt={photo.caption || "Gallery photo"}
                  className="w-full object-cover transition-transform group-hover:scale-105"
                  loading="lazy"
                />
                {photo.caption && (
                  <div className="bg-card p-3">
                    <p className="text-xs text-muted-foreground">{photo.caption}</p>
                  </div>
                )}
              </motion.div>
            ))}
          </motion.div>

          {photos.length < totalCount && (
            <div className="mt-12 text-center pb-8">
              <Button 
                onClick={() => setPage(p => p + 1)} 
                variant="outline" 
                className="rounded-full px-8 bg-white border-slate-200 text-slate-600 hover:bg-slate-50 shadow-sm font-display font-semibold"
              >
                Load More Photos
              </Button>
            </div>
          )}
        </>
      )}

      {/* Lightbox Modal */}
      <AnimatePresence>
        {selectedPhoto && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedPhoto(null)}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }}
              className="relative max-w-4xl w-full max-h-[90vh] flex flex-col items-center justify-center"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => setSelectedPhoto(null)}
                className="absolute -top-12 right-0 md:-right-12 p-2 text-white/70 hover:text-white transition-colors bg-white/10 hover:bg-white/20 rounded-full"
              >
                <X className="h-6 w-6" />
              </button>
              <img
                src={selectedPhoto.url}
                alt={selectedPhoto.caption || "Gallery photo large"}
                className="max-w-full max-h-[85vh] object-contain rounded-lg shadow-2xl"
              />
              {selectedPhoto.caption && (
                <p className="mt-4 text-white font-medium text-center text-sm bg-black/60 px-5 py-2.5 rounded-full border border-white/10 backdrop-blur-md">
                  {selectedPhoto.caption}
                </p>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
