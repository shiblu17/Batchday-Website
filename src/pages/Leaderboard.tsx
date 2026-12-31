import { motion } from "framer-motion";
import Leaderboard from "@/components/Leaderboard";
import Sponsors from "@/components/Sponsors";
import { RoyalPageHeader } from "@/components/AlponaBackdrop";

export default function LeaderboardPage() {
  return (
    <div className="container py-8 md:py-14 px-4 min-h-screen">
      <motion.div 
        initial={{ opacity: 0, y: 20 }} 
        animate={{ opacity: 1, y: 0 }}
        className="max-w-4xl mx-auto"
      >
        <RoyalPageHeader
          badge="JU-52 লাইভ র‍্যাংকিং"
          title="🏆 লিডারবোর্ড"
          subtitle="কোন হল বা ডিপার্টমেন্ট এগিয়ে আছে দেখে নাও!"
        />

        <div className="mb-8 -mx-4 sm:-mx-8 md:-mx-0">
          <Sponsors type="leaderboard" />
        </div>

        <Leaderboard />
      </motion.div>
    </div>
  );
}
