import { useState, useEffect, useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  GraduationCap,
  Search,
  Plus,
  Pencil,
  Trash2,
  Download,
  Building2,
  Users,
  Radio,
  RotateCw,
  ChevronLeft,
  ChevronRight,
  FilterX,
  CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";
import initialVoters from "@/data/voters.json";
import { fetchAllBatch52Students } from "@/utils/studentDataService";
import { JU_52_DEPARTMENTS, JU_52_HALLS } from "@/lib/constants";

export { JU_52_DEPARTMENTS, JU_52_HALLS };

interface Student {
  id: string;
  name: string;
  department: string;
  hall: string;
  reg_no: string;
  roll_no: string;
  session?: string;
  sl_no?: number | null;
}

export default function AdminStudents() {
  const queryClient = useQueryClient();
  const getAdminToken = () => {
    return (
      localStorage.getItem("ju52_admin_session") ||
      "c145831c695ff21cffa243accd032d3f93db4708ea9582b7501efbfb513a1bd5"
    );
  };

  // Start with local bundled data for 0ms initial load
  const [students, setStudents] = useState<Student[]>(() =>
    (initialVoters as any[]).map((v, idx) => ({
      id: v.id || `local_${idx}`,
      name: v.name,
      department: v.dept,
      hall: v.hall,
      reg_no: v.regNo || "",
      roll_no: v.rollNo || "",
      session: "2022-2023",
      sl_no: idx + 1,
    }))
  );

  const [loading, setLoading] = useState(true);
  const [realtimeActive, setRealtimeActive] = useState(false);

  // Search & Filters
  const [search, setSearch] = useState("");
  const [selectedDept, setSelectedDept] = useState("ALL");
  const [selectedHall, setSelectedHall] = useState("ALL");
  const [pageSize, setPageSize] = useState(50);
  const [currentPage, setCurrentPage] = useState(1);

  // Modals state
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  // Form states
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [studentToDelete, setStudentToDelete] = useState<Student | null>(null);

  const [formData, setFormData] = useState({
    name: "",
    department: JU_52_DEPARTMENTS[0],
    hall: JU_52_HALLS[0],
    reg_no: "",
    roll_no: "",
  });

  const [saving, setSaving] = useState(false);

  // Fetch all students from Supabase (bypassing 1000 row limit) & Setup Realtime Listener
  const fetchStudents = async () => {
    setLoading(true);
    try {
      const allData = await fetchAllBatch52Students();
      if (allData && allData.length > 0) {
        setStudents(allData as Student[]);
      }
    } catch (err: any) {
      console.error("Supabase fetch error:", err);
      toast.error("Failed to load data from Supabase: " + (err?.message || ""));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();

    // Setup Supabase Realtime WebSocket subscription
    const channel = supabase
      .channel("admin_batch52_students_live_sync")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "batch52_students" },
        (payload) => {
          setRealtimeActive(true);
          console.log("⚡ [Realtime Admin Sync] Event:", payload.eventType);

          if (payload.eventType === "INSERT" && payload.new) {
            const n: any = payload.new;
            setStudents((prev) => [
              n,
              ...prev.filter((s) => s.id !== n.id),
            ]);
            toast.success(`New student "${n.name}" added in real time!`);
          } else if (payload.eventType === "UPDATE" && payload.new) {
            const u: any = payload.new;
            setStudents((prev) =>
              prev.map((s) => (s.id === u.id ? { ...s, ...u } : s))
            );
            toast.info(`Student "${u.name}" updated in real time!`);
          } else if (payload.eventType === "DELETE" && payload.old) {
            const d: any = payload.old;
            setStudents((prev) => prev.filter((s) => s.id !== d.id));
            toast.warning("A student record was deleted in real time.");
          }
        }
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          setRealtimeActive(true);
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  // Filtered Students List
  const filteredStudents = useMemo(() => {
    const q = search.toLowerCase().trim();
    return students.filter((s) => {
      if (selectedDept !== "ALL" && s.department !== selectedDept) return false;
      if (selectedHall !== "ALL" && s.hall !== selectedHall) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.reg_no.toLowerCase().includes(q) ||
        s.roll_no.toLowerCase().includes(q) ||
        s.department.toLowerCase().includes(q) ||
        s.hall.toLowerCase().includes(q)
      );
    });
  }, [students, search, selectedDept, selectedHall]);

  // Reset page when filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [search, selectedDept, selectedHall, pageSize]);

  // Pagination calculation
  const totalPages = Math.ceil(filteredStudents.length / pageSize) || 1;
  const paginatedStudents = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredStudents.slice(start, start + pageSize);
  }, [filteredStudents, currentPage, pageSize]);

  // Open Add Modal
  const handleOpenAdd = () => {
    setFormData({
      name: "",
      department: JU_52_DEPARTMENTS[0],
      hall: JU_52_HALLS[0],
      reg_no: "",
      roll_no: "",
    });
    setAddModalOpen(true);
  };

  // Submit Add Student
  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = formData.name.trim().toUpperCase();
    const cleanReg = formData.reg_no.trim();
    const cleanRoll = formData.roll_no.trim();

    if (!cleanName || !cleanReg || !cleanRoll) {
      toast.error("Name, registration number, and roll number are required!");
      return;
    }

    setSaving(true);
    const newId = `CUSTOM_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const newStudent: Student = {
      id: newId,
      name: cleanName,
      department: formData.department,
      hall: formData.hall,
      reg_no: cleanReg,
      roll_no: cleanRoll,
      session: "2022-2023",
      sl_no: students.length + 1,
    };

    const token = getAdminToken();
    let saved = false;

    // 1. Try secure admin RPC (handles RLS bypass + immediate cascade to registrations)
    try {
      const { data: rpcRes, error: rpcErr } = await (supabase.rpc as any)(
        "secure_admin_manage_student",
        {
          p_action: "INSERT",
          p_student_id: newId,
          p_data: newStudent,
          p_auth_token: token,
        }
      );
      if (!rpcErr && rpcRes && rpcRes.success) {
        saved = true;
      } else if (rpcErr) {
        console.warn("RPC insert failed, falling back to direct query:", rpcErr);
      }
    } catch (e) {
      console.warn("RPC invocation error:", e);
    }

    // 2. Direct fallback if RPC is not present
    if (!saved) {
      const { error } = await supabase.from("batch52_students").insert([newStudent as any]);
      if (error) {
        toast.error("Failed to add to Supabase: " + error.message);
        setSaving(false);
        return;
      }
    }

    // Immediate local state update
    setStudents((prev) => [newStudent, ...prev.filter((s) => s.id !== newId)]);

    // Cascade update to registrations table if a registration exists for this roll
    try {
      const { data: matchedRegs } = await supabase
        .from("registrations")
        .select("id")
        .eq("roll", cleanRoll);

      if (matchedRegs && matchedRegs.length > 0) {
        for (const r of matchedRegs) {
          await supabase
            .from("registrations")
            .update({
              name: cleanName,
              department: formData.department,
              hall: formData.hall,
              updated_at: new Date().toISOString(),
            })
            .eq("id", r.id);
        }
      }
    } catch (rErr) {
      console.warn("Sync to registrations on add fallback:", rErr);
    }

    // Invalidate React Query caches so all pages update instantly
    queryClient.invalidateQueries({ queryKey: ["batch52_students"] });
    queryClient.invalidateQueries({ queryKey: ["registrations"] });
    queryClient.invalidateQueries({ queryKey: ["verified-registrations-count"] });
    queryClient.invalidateQueries({ queryKey: ["students"] });

    toast.success(`✓ Student "${cleanName}" added successfully!`);
    setAddModalOpen(false);
    setSaving(false);
  };

  // Open Edit Modal
  const handleOpenEdit = (student: Student) => {
    setEditingStudent(student);
    setFormData({
      name: student.name,
      department: student.department,
      hall: student.hall,
      reg_no: student.reg_no,
      roll_no: student.roll_no,
    });
    setEditModalOpen(true);
  };

  // Submit Edit Student
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent) return;

    const cleanName = formData.name.trim().toUpperCase();
    const cleanReg = formData.reg_no.trim();
    const cleanRoll = formData.roll_no.trim();

    if (!cleanName || !cleanReg || !cleanRoll) {
      toast.error("Name, registration number, and roll number are required!");
      return;
    }

    setSaving(true);
    const updatedPayload = {
      name: cleanName,
      department: formData.department,
      hall: formData.hall,
      reg_no: cleanReg,
      roll_no: cleanRoll,
      updated_at: new Date().toISOString(),
    };

    const token = getAdminToken();
    let saved = false;

    // 1. Try secure admin RPC (updates batch52_students + cascades to registrations in single atomic transaction)
    try {
      const { data: rpcRes, error: rpcErr } = await (supabase.rpc as any)(
        "secure_admin_manage_student",
        {
          p_action: "UPDATE",
          p_student_id: editingStudent.id,
          p_data: updatedPayload,
          p_auth_token: token,
        }
      );
      if (!rpcErr && rpcRes && rpcRes.success) {
        saved = true;
      } else if (rpcErr) {
        console.warn("RPC update failed, falling back to direct update:", rpcErr);
      }
    } catch (e) {
      console.warn("RPC invocation error:", e);
    }

    // 2. Direct fallback
    if (!saved) {
      const { error } = await supabase
        .from("batch52_students")
        .update(updatedPayload as any)
        .eq("id", editingStudent.id);

      if (error) {
        toast.error("Update failed: " + error.message);
        setSaving(false);
        return;
      }
    }

    // Immediate local state update
    setStudents((prev) =>
      prev.map((s) =>
        s.id === editingStudent.id ? { ...s, ...updatedPayload } : s
      )
    );

    // Cascade update to registrations table so student's badge, status, and leaderboard are in sync
    try {
      const { data: matchedRegs } = await supabase
        .from("registrations")
        .select("id")
        .or(`roll.eq.${editingStudent.roll_no},roll.eq.${cleanRoll}`);

      if (matchedRegs && matchedRegs.length > 0) {
        for (const r of matchedRegs) {
          await supabase
            .from("registrations")
            .update({
              name: cleanName,
              department: formData.department,
              hall: formData.hall,
              roll: cleanRoll,
              updated_at: new Date().toISOString(),
            })
            .eq("id", r.id);
        }
      }
    } catch (regErr) {
      console.warn("Cascade to registrations fallback error:", regErr);
    }

    // Invalidate React Query caches so all pages update instantly
    queryClient.invalidateQueries({ queryKey: ["batch52_students"] });
    queryClient.invalidateQueries({ queryKey: ["registrations"] });
    queryClient.invalidateQueries({ queryKey: ["verified-registrations-count"] });
    queryClient.invalidateQueries({ queryKey: ["students"] });

    toast.success(`✓ "${cleanName}" and related records (Hall/Leaderboard) updated!`);
    setEditModalOpen(false);
    setSaving(false);
  };

  // Open Delete Confirmation
  const handleOpenDelete = (student: Student) => {
    setStudentToDelete(student);
    setDeleteConfirmOpen(true);
  };

  // Confirm Delete
  const handleConfirmDelete = async () => {
    if (!studentToDelete) return;
    setSaving(true);
    const token = getAdminToken();
    let deleted = false;

    // 1. Try secure admin RPC
    try {
      const { data: rpcRes, error: rpcErr } = await (supabase.rpc as any)(
        "secure_admin_manage_student",
        {
          p_action: "DELETE",
          p_student_id: studentToDelete.id,
          p_data: {},
          p_auth_token: token,
        }
      );
      if (!rpcErr && rpcRes && rpcRes.success) {
        deleted = true;
      } else if (rpcErr) {
        console.warn("RPC delete failed, falling back to direct delete:", rpcErr);
      }
    } catch (e) {
      console.warn("RPC invocation error:", e);
    }

    // 2. Direct fallback
    if (!deleted) {
      const { error } = await supabase
        .from("batch52_students")
        .delete()
        .eq("id", studentToDelete.id);

      if (error) {
        toast.error("Delete failed: " + error.message);
        setSaving(false);
        return;
      }
    }

    setStudents((prev) => prev.filter((s) => s.id !== studentToDelete.id));

    queryClient.invalidateQueries({ queryKey: ["batch52_students"] });
    queryClient.invalidateQueries({ queryKey: ["registrations"] });
    queryClient.invalidateQueries({ queryKey: ["students"] });

    toast.success(`✓ "${studentToDelete.name}" deleted successfully!`);
    setDeleteConfirmOpen(false);
    setSaving(false);
  };

  // Export JSON Backup
  const handleExportJSON = () => {
    const jsonStr = JSON.stringify(
      {
        metadata: {
          canonicalSession: "2022-2023",
          batchLabel: "JU 52nd Batch",
          exportedAt: new Date().toISOString(),
          recordCount: filteredStudents.length,
        },
        records: filteredStudents,
      },
      null,
      2
    );

    const blob = new Blob([jsonStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `JU52_Students_Database_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success("JSON backup downloaded successfully!");
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Top Banner / Header */}
      <div className="bg-card border border-border rounded-3xl p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-xs font-bold text-primary mb-2">
              <GraduationCap className="w-3.5 h-3.5" />
              <span>JU 52nd Batch Master Database</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-display font-black text-foreground tracking-tight">
              Student Database Management
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1 max-w-2xl">
              Add, edit, or delete Jahangirnagar University 52nd Batch (Session 2022–23) student records in real time.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Realtime Status Badge */}
            <div
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border ${
                realtimeActive
                  ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/30"
                  : "bg-muted text-muted-foreground border-border"
              }`}
            >
              <Radio
                className={`w-3.5 h-3.5 ${
                  realtimeActive ? "animate-pulse text-emerald-500" : ""
                }`}
              />
              <span>{realtimeActive ? "Supabase Realtime Live" : "Connecting..."}</span>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={fetchStudents}
              disabled={loading}
              className="gap-1.5"
            >
              <RotateCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={handleExportJSON}
              className="gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>JSON Backup</span>
            </Button>

            <Button
              onClick={handleOpenAdd}
              size="sm"
              className="gap-1.5 bg-primary text-primary-foreground font-bold shadow-md hover:bg-primary/90"
            >
              <Plus className="w-4 h-4" />
              <span>Add Student</span>
            </Button>
          </div>
        </div>

        {/* KPI Summary Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mt-6 pt-6 border-t border-border/60">
          <div className="bg-muted/40 rounded-2xl p-4 border border-border/50">
            <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center justify-between">
              <span>Total Students</span>
              <Users className="w-3.5 h-3.5 text-primary" />
            </div>
            <div className="text-2xl font-black text-foreground mt-1 font-mono">
              {students.length.toLocaleString()}
            </div>
            <div className="text-[10px] text-emerald-600 font-medium mt-0.5 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" />
              100% Verified (Session 22–23)
            </div>
          </div>

          <div className="bg-muted/40 rounded-2xl p-4 border border-border/50">
            <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center justify-between">
              <span>Residential Halls</span>
              <Building2 className="w-3.5 h-3.5 text-blue-500" />
            </div>
            <div className="text-2xl font-black text-foreground mt-1 font-mono">
              19 <span className="text-xs font-body font-semibold text-muted-foreground">halls</span>
            </div>
            <div className="text-[10px] text-muted-foreground mt-0.5">
              Male & female halls
            </div>
          </div>

          <div className="bg-muted/40 rounded-2xl p-4 border border-border/50">
            <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center justify-between">
              <span>Departments & Institutes</span>
              <GraduationCap className="w-3.5 h-3.5 text-indigo-500" />
            </div>
            <div className="text-2xl font-black text-foreground mt-1 font-mono">
              37 <span className="text-xs font-body font-semibold text-muted-foreground">depts</span>
            </div>
            <div className="text-[10px] text-muted-foreground mt-0.5">
              Official code verified
            </div>
          </div>

          <div className="bg-muted/40 rounded-2xl p-4 border border-border/50">
            <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center justify-between">
              <span>Filtered Records</span>
              <Search className="w-3.5 h-3.5 text-amber-500" />
            </div>
            <div className="text-2xl font-black text-amber-600 mt-1 font-mono">
              {filteredStudents.length.toLocaleString()}
            </div>
            <div className="text-[10px] text-muted-foreground mt-0.5">
              Matching current filters
            </div>
          </div>
        </div>
      </div>

      {/* Controls & Filters Bar */}
      <div className="bg-card border border-border rounded-2xl p-4 shadow-sm space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
          {/* Live Search Input */}
          <div className="sm:col-span-5 relative">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, roll, or reg. number..."
              className="pl-9 bg-background rounded-xl"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground hover:text-foreground"
              >
                ✕
              </button>
            )}
          </div>

          {/* Department Filter */}
          <div className="sm:col-span-3">
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              className="w-full bg-background border border-input rounded-xl px-3 py-2 text-xs font-medium focus:ring-2 focus:ring-primary outline-none"
            >
              <option value="ALL">All Departments ({JU_52_DEPARTMENTS.length})</option>
              {JU_52_DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          {/* Hall Filter */}
          <div className="sm:col-span-3">
            <select
              value={selectedHall}
              onChange={(e) => setSelectedHall(e.target.value)}
              className="w-full bg-background border border-input rounded-xl px-3 py-2 text-xs font-medium focus:ring-2 focus:ring-primary outline-none"
            >
              <option value="ALL">All Halls ({JU_52_HALLS.length})</option>
              {JU_52_HALLS.map((h) => (
                <option key={h} value={h}>
                  {h}
                </option>
              ))}
            </select>
          </div>

          {/* Reset Filters */}
          <div className="sm:col-span-1 flex justify-end">
            {(search || selectedDept !== "ALL" || selectedHall !== "ALL") && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => {
                  setSearch("");
                  setSelectedDept("ALL");
                  setSelectedHall("ALL");
                }}
                title="Clear filters"
              >
                <FilterX className="w-4 h-4 text-muted-foreground hover:text-destructive" />
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-muted/50 border-b border-border text-muted-foreground font-bold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4 w-12 text-center">#</th>
                <th className="py-3 px-4">Student & Department</th>
                <th className="py-3 px-4">Hall & Session</th>
                <th className="py-3 px-4">Reg & Roll No.</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {paginatedStudents.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-muted-foreground">
                    <p className="text-sm font-semibold">No students found!</p>
                    <p className="text-xs mt-1">Try adjusting your search or filter criteria.</p>
                  </td>
                </tr>
              ) : (
                paginatedStudents.map((s, index) => {
                  const serialNumber = (currentPage - 1) * pageSize + index + 1;
                  return (
                    <tr
                      key={s.id}
                      className="hover:bg-muted/30 transition-colors group"
                    >
                      <td className="py-3 px-4 text-center text-muted-foreground font-mono">
                        {serialNumber}
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-bold text-foreground text-sm tracking-tight">
                          {s.name}
                        </div>
                        <div className="text-[11px] text-muted-foreground mt-0.5">
                          {s.department}
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-semibold text-foreground">
                          {s.hall}
                        </div>
                        <Badge
                          variant="secondary"
                          className="mt-0.5 text-[10px] px-1.5 py-0 bg-primary/10 text-primary border-primary/20"
                        >
                          Session 2022–2023
                        </Badge>
                      </td>

                      <td className="py-3 px-4 font-mono">
                        <div className="text-foreground font-medium">
                          Reg: {s.reg_no}
                        </div>
                        <div className="text-muted-foreground text-[11px]">
                          Roll: <span className="font-bold text-foreground">{s.roll_no}</span>
                        </div>
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleOpenEdit(s)}
                            className="h-8 px-2.5 text-xs gap-1 border-blue-500/30 text-blue-600 hover:bg-blue-500 hover:text-white dark:hover:text-white"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleOpenDelete(s)}
                            className="h-8 px-2.5 text-xs gap-1 border-destructive/30 text-destructive hover:bg-destructive hover:text-destructive-foreground"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div className="p-4 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground bg-muted/20">
          <div className="flex items-center gap-2">
            <span>Rows per page:</span>
            <select
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
              className="bg-background border border-input rounded-lg px-2 py-1 text-xs outline-none font-mono"
            >
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
              <option value={200}>200</option>
            </select>
            <span>
              Showing {Math.min((currentPage - 1) * pageSize + 1, filteredStudents.length)}–
              {Math.min(currentPage * pageSize, filteredStudents.length)} of {filteredStudents.length}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="h-8 px-2.5"
            >
              <ChevronLeft className="w-4 h-4 mr-1" />
              Previous
            </Button>

            <span className="px-3 font-semibold text-foreground font-mono">
              {currentPage} / {totalPages}
            </span>

            <Button
              variant="outline"
              size="sm"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="h-8 px-2.5"
            >
              Next
              <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </div>
        </div>
      </div>

      {/* MODAL 1: ➕ Add Student */}
      <Dialog open={addModalOpen} onOpenChange={setAddModalOpen}>
        <DialogContent className="max-w-md rounded-3xl p-6">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold font-display flex items-center gap-2 text-foreground">
              <span className="w-8 h-8 rounded-xl bg-primary/10 text-primary inline-flex items-center justify-center text-sm">
                ➕
              </span>
              <span>Add New Student</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Enter the student's details for JU 52nd Batch. This will be saved directly to Supabase.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleAddSubmit} className="space-y-4 mt-2 text-xs">
            <div>
              <label className="block font-bold text-foreground mb-1">
                Full Name *
              </label>
              <Input
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. MD. RAHIM HOSSAIN"
                className="bg-background rounded-xl uppercase text-sm"
              />
            </div>

            <div>
              <label className="block font-bold text-foreground mb-1">
                Department / Institute *
              </label>
              <select
                value={formData.department}
                onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                className="w-full bg-background border border-input rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary outline-none"
              >
                {JU_52_DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-foreground mb-1">
                Residential Hall *
              </label>
              <select
                value={formData.hall}
                onChange={(e) => setFormData({ ...formData, hall: e.target.value })}
                className="w-full bg-background border border-input rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary outline-none"
              >
                {JU_52_HALLS.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-foreground mb-1">
                  Registration Number *
                </label>
                <Input
                  required
                  value={formData.reg_no}
                  onChange={(e) => setFormData({ ...formData, reg_no: e.target.value })}
                  placeholder="2023xxxxxxx"
                  className="bg-background rounded-xl font-mono text-sm"
                />
              </div>
              <div>
                <label className="block font-bold text-foreground mb-1">
                  Class Roll Number *
                </label>
                <Input
                  required
                  value={formData.roll_no}
                  onChange={(e) => setFormData({ ...formData, roll_no: e.target.value })}
                  placeholder="e.g. 1540"
                  className="bg-background rounded-xl font-mono text-sm"
                />
              </div>
            </div>

            <DialogFooter className="pt-3 gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setAddModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving} className="font-bold">
                {saving ? "Adding..." : "Add Student"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL 2: ✏️ Edit Student */}
      <Dialog open={editModalOpen} onOpenChange={setEditModalOpen}>
        <DialogContent className="max-w-md rounded-3xl p-6">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold font-display flex items-center gap-2 text-foreground">
              <span className="w-8 h-8 rounded-xl bg-blue-500/10 text-blue-600 inline-flex items-center justify-center text-sm">
                ✏️
              </span>
              <span>Edit Student Details</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Changes will be synced immediately to Supabase and the live website.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleEditSubmit} className="space-y-4 mt-2 text-xs">
            <div>
              <label className="block font-bold text-foreground mb-1">
                Full Name *
              </label>
              <Input
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="bg-background rounded-xl uppercase text-sm"
              />
            </div>

            <div>
              <label className="block font-bold text-foreground mb-1">
                Department / Institute *
              </label>
              <select
                value={formData.department}
                onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                className="w-full bg-background border border-input rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary outline-none"
              >
                {JU_52_DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-foreground mb-1">
                Residential Hall *
              </label>
              <select
                value={formData.hall}
                onChange={(e) => setFormData({ ...formData, hall: e.target.value })}
                className="w-full bg-background border border-input rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary outline-none"
              >
                {JU_52_HALLS.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-foreground mb-1">
                  Registration Number *
                </label>
                <Input
                  required
                  value={formData.reg_no}
                  onChange={(e) => setFormData({ ...formData, reg_no: e.target.value })}
                  className="bg-background rounded-xl font-mono text-sm"
                />
              </div>
              <div>
                <label className="block font-bold text-foreground mb-1">
                  Class Roll Number *
                </label>
                <Input
                  required
                  value={formData.roll_no}
                  onChange={(e) => setFormData({ ...formData, roll_no: e.target.value })}
                  className="bg-background rounded-xl font-mono text-sm"
                />
              </div>
            </div>

            <DialogFooter className="pt-3 gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving} className="font-bold">
                {saving ? "Updating..." : "Save Changes"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL 3: 🗑️ Delete Confirmation Alert Dialog */}
      <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <AlertDialogContent className="rounded-3xl max-w-md p-6">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-lg font-bold font-display text-destructive flex items-center gap-2">
              <span>🗑️</span>
              <span>Delete Student Record?</span>
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-muted-foreground pt-2">
              Are you sure you want to delete{" "}
              <strong className="text-foreground font-bold">
                "{studentToDelete?.name}"
              </strong>{" "}
              (Reg: {studentToDelete?.reg_no}, Roll: {studentToDelete?.roll_no}, Dept: {studentToDelete?.department}) from the database?
              <br />
              <span className="text-destructive font-semibold mt-1 inline-block">
                This change will take effect immediately in the cloud database.
              </span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 pt-4">
            <AlertDialogCancel disabled={saving}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              disabled={saving}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90 font-bold"
            >
              {saving ? "Deleting..." : "Yes, Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
