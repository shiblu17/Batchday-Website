import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/integrations/supabase/client';
import { Loader2 } from 'lucide-react';
import LeaderboardCard from './LeaderboardCard';
import { getCanonicalHall, getCanonicalDepartment } from '@/utils/academicDataNormalizer';

interface LeaderboardItem {
  id: string;
  name: string;
  registered: number;
  total: number;
}

export default function Leaderboard() {
  const [activeTab, setActiveTab] = useState<'departments' | 'halls'>('departments');
  const [departments, setDepartments] = useState<LeaderboardItem[]>([]);
  const [halls, setHalls] = useState<LeaderboardItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLeaderboard();

    // Subscribe to real-time changes
    const channel = supabase
      .channel('leaderboard-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'registrations' }, () => {
        fetchLeaderboard();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchLeaderboard = async () => {
    setLoading(true);
    try {
      const { data: regs } = await supabase.rpc("get_public_leaderboard_stats");
      const { data: depts } = await supabase.from("departments").select("*");
      const { data: hl } = await supabase.from("halls").select("*");

      if (!depts || !hl) return;

      const deptCounts: Record<string, number> = {};
      const hallCounts: Record<string, number> = {};

      regs?.forEach(r => {
        if (r.status === 'verified') {
          const cDept = getCanonicalDepartment(r.department);
          const cHall = getCanonicalHall(r.hall);
          if (cDept) {
            deptCounts[cDept] = (deptCounts[cDept] || 0) + 1;
          }
          if (cHall) {
            hallCounts[cHall] = (hallCounts[cHall] || 0) + 1;
          }
        }
      });

      setDepartments(depts.map(d => {
        const cDept = getCanonicalDepartment(d.name);
        return {
          id: d.id,
          name: d.name,
          registered: deptCounts[cDept] ?? deptCounts[d.name] ?? 0,
          total: d.capacity || 60
        };
      }).sort((a,b) => b.registered - a.registered));

      setHalls(hl.map(h => {
        const cHall = getCanonicalHall(h.name);
        return {
          id: h.id,
          name: h.name,
          registered: hallCounts[cHall] ?? hallCounts[h.name] ?? 0,
          total: h.capacity || 200
        };
      }).sort((a,b) => b.registered - a.registered));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-8 pb-20">
      <div className="flex justify-center p-1.5 bg-muted/80 border border-border/70 rounded-2xl w-full max-w-md mx-auto shadow-xs">
        <button
          onClick={() => setActiveTab('departments')}
          className={`flex-1 py-2.5 px-6 rounded-xl font-display font-bold text-sm transition-all cursor-pointer ${
            activeTab === 'departments' 
              ? 'bg-card text-primary shadow-sm ring-1 ring-border/60' 
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          Department
        </button>
        <button
          onClick={() => setActiveTab('halls')}
          className={`flex-1 py-2.5 px-6 rounded-xl font-display font-bold text-sm transition-all cursor-pointer ${
            activeTab === 'halls' 
              ? 'bg-card text-primary shadow-sm ring-1 ring-border/60' 
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          Hall
        </button>
      </div>

      <div className="min-h-[400px]">
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-32 rounded-2xl bg-card border border-border/60 animate-pulse flex flex-col gap-3 p-5">
                <div className="flex gap-4 items-center">
                  <div className="w-12 h-12 rounded-xl bg-muted" />
                  <div className="h-6 w-48 bg-muted rounded-lg" />
                </div>
                <div className="flex items-center gap-4 mt-1">
                  <div className="flex-1 h-3 bg-muted rounded-full" />
                  <div className="w-10 h-6 bg-muted rounded-lg" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-4"
            >
              { (activeTab === 'departments' ? departments : halls).length === 0 ? (
                <div className="text-center py-24 bg-card/60 rounded-3xl border-2 border-dashed border-border mt-4">
                  <div className="h-16 w-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm text-2xl">
                    📊
                  </div>
                  <h3 className="font-display text-xl font-bold text-foreground">No data yet!</h3>
                  <p className="text-muted-foreground text-sm mt-2">Detailed registration ratios will appear here as soon as sign-ups begin.</p>
                </div>
              ) : (
                (activeTab === 'departments' ? departments : halls).map((item, index) => (
                  <LeaderboardCard
                    key={item.id}
                    rank={index + 1}
                    name={item.name}
                    registered={item.registered}
                    total={item.total}
                  />
                ))
              )}
            </motion.div>
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}
