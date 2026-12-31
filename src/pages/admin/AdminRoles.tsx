import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Users,
  UserPlus,
  Shield,
  ShieldCheck,
  Key,
  Check,
  Copy,
  Edit,
  Trash2,
  Lock,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Sparkles,
  Eye,
  EyeOff,
  Film,
  MessageCircleHeart,
  CreditCard,
  QrCode,
  ImageIcon,
  Trophy,
  CalendarDays,
  Download,
  Settings,
  ShieldAlert,
  Search,
  GraduationCap,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ADMIN_SECTIONS,
  type AdminSectionKey,
  type ModeratorUser,
  fetchModerators,
  saveModerators,
  hashModeratorPassword,
} from "@/utils/adminPermissionsService";
import { toast } from "sonner";

// Mapping icon names to Lucide icons
const SECTION_ICONS: Record<string, any> = {
  Film,
  MessageCircleHeart,
  CreditCard,
  QrCode,
  ImageIcon,
  Trophy,
  CalendarDays,
  Download,
  Settings,
  GraduationCap,
};

// 1-Click Role Presets
interface RolePreset {
  name: string;
  roleTitle: string;
  sections: AdminSectionKey[];
  badgeColor: string;
  icon: any;
}

const ROLE_PRESETS: RolePreset[] = [
  {
    name: "Reels Moderator",
    roleTitle: "Reels Moderator",
    sections: ["reels"],
    badgeColor: "bg-purple-500/10 text-purple-600 border-purple-500/20",
    icon: Film,
  },
  {
    name: "Confession Moderator",
    roleTitle: "Confession Moderator",
    sections: ["confessions"],
    badgeColor: "bg-pink-500/10 text-pink-600 border-pink-500/20",
    icon: MessageCircleHeart,
  },
  {
    name: "Gate Scanner",
    roleTitle: "Gate Verifier",
    sections: ["scanner"],
    badgeColor: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
    icon: QrCode,
  },
  {
    name: "Payment Verifier",
    roleTitle: "Payment Officer",
    sections: ["payments"],
    badgeColor: "bg-amber-500/10 text-amber-600 border-amber-500/20",
    icon: CreditCard,
  },
  {
    name: "Media & Gallery",
    roleTitle: "Media Team",
    sections: ["gallery", "reels"],
    badgeColor: "bg-blue-500/10 text-blue-600 border-blue-500/20",
    icon: ImageIcon,
  },
  {
    name: "Student Database Admin",
    roleTitle: "Database Moderator",
    sections: ["students"],
    badgeColor: "bg-blue-500/10 text-blue-600 border-blue-500/20",
    icon: GraduationCap,
  },
  {
    name: "All-Rounder (Non-Finance)",
    roleTitle: "Event Coordinator",
    sections: ["reels", "confessions", "scanner", "gallery", "leaderboard", "timeline"],
    badgeColor: "bg-primary/10 text-primary border-primary/20",
    icon: Sparkles,
  },
];

export default function AdminRoles() {
  const { isSuperAdmin, user } = useAuth();
  const [moderators, setModerators] = useState<ModeratorUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  // Dialog State for Add/Edit
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isPasswordResetOpen, setIsPasswordResetOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedModerator, setSelectedModerator] = useState<ModeratorUser | null>(null);

  // Form Fields
  const [formId, setFormId] = useState<string | null>(null);
  const [formName, setFormName] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formRoleTitle, setFormRoleTitle] = useState("");
  const [formPassword, setFormPassword] = useState("");
  const [formAllowedSections, setFormAllowedSections] = useState<AdminSectionKey[]>([]);
  const [formIsActive, setFormIsActive] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // New Password state for password reset
  const [newPassword, setNewPassword] = useState("");

  // Load moderators on mount
  useEffect(() => {
    loadModeratorsList();
  }, []);

  const loadModeratorsList = async () => {
    setIsLoading(true);
    try {
      const data = await fetchModerators();
      setModerators(data);
    } catch (err) {
      toast.error("Failed to load moderator list");
    } finally {
      setIsLoading(false);
    }
  };

  // Open modal for new moderator
  const handleOpenAdd = () => {
    setFormId(null);
    setFormName("");
    setFormEmail("");
    setFormRoleTitle("Moderator");
    setFormPassword("");
    setFormAllowedSections(["reels"]);
    setFormIsActive(true);
    setShowPassword(false);
    setIsDialogOpen(true);
  };

  // Open modal for editing
  const handleOpenEdit = (mod: ModeratorUser) => {
    setFormId(mod.id);
    setFormName(mod.name);
    setFormEmail(mod.email);
    setFormRoleTitle(mod.roleTitle);
    setFormPassword(""); // Leave empty unless changing
    setFormAllowedSections(mod.allowedSections || []);
    setFormIsActive(mod.isActive);
    setShowPassword(false);
    setIsDialogOpen(true);
  };

  // Apply Role Preset
  const handleApplyPreset = (preset: RolePreset) => {
    setFormRoleTitle(preset.roleTitle);
    setFormAllowedSections(preset.sections);
    toast.info(`'${preset.name}' preset applied`);
  };

  // Toggle individual section permission
  const handleToggleSection = (key: AdminSectionKey) => {
    setFormAllowedSections((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  // Select / Deselect All
  const handleSelectAll = () => {
    setFormAllowedSections(ADMIN_SECTIONS.map((s) => s.key));
  };
  const handleDeselectAll = () => {
    setFormAllowedSections([]);
  };

  // Save Moderator (Create or Update)
  const handleSaveModerator = async (e: React.FormEvent) => {
    e.preventDefault();

    const cleanEmail = formEmail.toLowerCase().trim();
    const cleanName = formName.trim();
    const cleanTitle = formRoleTitle.trim();

    if (!cleanName || !cleanEmail || !cleanTitle) {
      toast.error("Please fill in name, email, and role title");
      return;
    }

    if (!formId && !formPassword.trim()) {
      toast.error("A password is required for new moderators");
      return;
    }

    if (formAllowedSections.length === 0) {
      toast.error("Please select at least one section permission");
      return;
    }

    setIsSaving(true);
    try {
      let updatedList = [...moderators];

      if (formId) {
        // Updating existing
        const index = updatedList.findIndex((m) => m.id === formId);
        if (index !== -1) {
          const current = updatedList[index];
          let passwordHash = current.passwordHash;
          if (formPassword.trim()) {
            passwordHash = await hashModeratorPassword(formPassword.trim());
          }

          updatedList[index] = {
            ...current,
            name: cleanName,
            email: cleanEmail,
            roleTitle: cleanTitle,
            passwordHash,
            allowedSections: formAllowedSections,
            isActive: formIsActive,
            updatedAt: new Date().toISOString(),
          };
        }
      } else {
        // Creating new
        const exists = updatedList.some((m) => m.email.toLowerCase() === cleanEmail);
        if (exists) {
          toast.error("A moderator with this email already exists!");
          setIsSaving(false);
          return;
        }

        const passwordHash = await hashModeratorPassword(formPassword.trim());
        const newMod: ModeratorUser = {
          id: `mod_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
          email: cleanEmail,
          name: cleanName,
          roleTitle: cleanTitle,
          passwordHash,
          allowedSections: formAllowedSections,
          isActive: formIsActive,
          createdAt: new Date().toISOString(),
        };

        updatedList.push(newMod);
      }

      const success = await saveModerators(updatedList);
      if (success) {
        setModerators(updatedList);
        setIsDialogOpen(false);
        toast.success(
          formId ? "Moderator updated successfully!" : "New moderator created successfully!"
        );
      } else {
        toast.error("Failed to save changes. Please try again.");
      }
    } catch (err) {
      toast.error("An unexpected error occurred");
    } finally {
      setIsSaving(false);
    }
  };

  // Toggle Active/Inactive status
  const handleToggleStatus = async (mod: ModeratorUser) => {
    const updated = moderators.map((m) =>
      m.id === mod.id ? { ...m, isActive: !m.isActive, updatedAt: new Date().toISOString() } : m
    );
    setModerators(updated);
    const success = await saveModerators(updated);
    if (success) {
      toast.success(
        mod.isActive ? `'${mod.name}' deactivated` : `'${mod.name}' activated`
      );
    } else {
      toast.error("Failed to update status");
      loadModeratorsList();
    }
  };

  // Delete Moderator
  const handleDeleteModerator = async () => {
    if (!selectedModerator) return;
    setIsSaving(true);
    try {
      const updated = moderators.filter((m) => m.id !== selectedModerator.id);
      const success = await saveModerators(updated);
      if (success) {
        setModerators(updated);
        setIsDeleteDialogOpen(false);
        setSelectedModerator(null);
        toast.success("Moderator deleted!");
      } else {
        toast.error("Failed to delete moderator");
      }
    } catch {
      toast.error("Delete failed");
    } finally {
      setIsSaving(false);
    }
  };

  // Password Reset
  const handleResetPassword = async () => {
    if (!selectedModerator || !newPassword.trim()) {
      toast.error("Please enter a new password");
      return;
    }
    setIsSaving(true);
    try {
      const passwordHash = await hashModeratorPassword(newPassword.trim());
      const updated = moderators.map((m) =>
        m.id === selectedModerator.id
          ? { ...m, passwordHash, updatedAt: new Date().toISOString() }
          : m
      );
      const success = await saveModerators(updated);
      if (success) {
        setModerators(updated);
        setIsPasswordResetOpen(false);
        toast.success(`Password updated for '${selectedModerator.name}'!`);
        setNewPassword("");
      } else {
        toast.error("Failed to update password");
      }
    } catch {
      toast.error("An error occurred");
    } finally {
      setIsSaving(false);
    }
  };

  // Copy Login credentials snippet
  const handleCopyCredentials = (mod: ModeratorUser) => {
    const text = `🔐 JU-52 Batch Day Admin Access\n👤 Name: ${mod.name}\n🏷️ Role: ${mod.roleTitle}\n📧 Email: ${mod.email}\n🌐 Login Link: https://batchday52ju.xyz/admin/login\n\n📌 Log in using the link above to access your assigned sections.`;
    navigator.clipboard.writeText(text);
    toast.success("Login instructions copied to clipboard!");
  };

  // Filter moderators by search query
  const filteredModerators = moderators.filter(
    (m) =>
      m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.roleTitle.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (!isSuperAdmin) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-6">
        <ShieldAlert className="w-12 h-12 text-destructive mb-3" />
        <h2 className="text-xl font-bold font-display">Access Restricted</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Only the Super Admin can manage team members and permissions.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-card border border-border p-6 rounded-2xl shadow-sm relative overflow-hidden">
        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-primary/10 text-primary border border-primary/20 flex items-center gap-1">
              👑 Super Admin Control
            </span>
            <span className="text-xs text-muted-foreground">
              {user?.email}
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold font-display tracking-tight text-foreground flex items-center gap-3">
            Team & Role Permissions
            <ShieldCheck className="w-7 h-7 text-primary shrink-0" />
          </h1>
          <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
            Grant volunteers and moderators targeted section access (Reels, Confessions, Scanner, Gallery, etc.) without full admin privileges.
          </p>
        </div>

        <div className="flex items-center gap-2 z-10 shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={loadModeratorsList}
            disabled={isLoading}
            className="gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button onClick={handleOpenAdd} className="gap-2 shadow-md shadow-primary/20">
            <UserPlus className="w-4 h-4" />
            New Moderator
          </Button>
        </div>

        {/* Ambient background decoration */}
        <div className="absolute right-0 top-0 w-80 h-full bg-gradient-to-l from-primary/5 to-transparent pointer-events-none" />
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-card border border-border rounded-xl p-4 flex items-center gap-4 shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Total Moderators</p>
            <p className="text-2xl font-bold font-display">{moderators.length}</p>
          </div>
        </div>

        <div className="bg-card border border-border rounded-xl p-4 flex items-center gap-4 shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Active Moderators</p>
            <p className="text-2xl font-bold font-display text-emerald-600">
              {moderators.filter((m) => m.isActive).length}
            </p>
          </div>
        </div>

        <div className="bg-card border border-border rounded-xl p-4 flex items-center gap-4 shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-blue-500/10 text-blue-600 flex items-center justify-center shrink-0">
            <Shield className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Security Encryption</p>
            <p className="text-sm font-semibold text-blue-600 flex items-center gap-1 mt-1">
              <Check className="w-4 h-4" /> SHA-256 Salted
            </p>
          </div>
        </div>
      </div>

      {/* Search and Filter */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by name, email, or role..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 h-10"
          />
        </div>
        <div className="text-xs text-muted-foreground self-end sm:self-center">
          Showing {filteredModerators.length} moderator{filteredModerators.length === 1 ? "" : "s"}
        </div>
      </div>

      {/* Moderators List */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-24 gap-3 bg-card border border-border rounded-2xl">
          <RefreshCw className="w-8 h-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Loading moderators...</p>
        </div>
      ) : filteredModerators.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center bg-card border border-dashed border-border rounded-2xl p-6">
          <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mb-3 text-muted-foreground">
            <Users className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold">No moderators found</h3>
          <p className="text-sm text-muted-foreground mt-1 max-w-md">
            {searchQuery
              ? "No moderators match your search query."
              : "No moderators have been added yet. Add a moderator to assign specific section permissions."}
          </p>
          {!searchQuery && (
            <Button onClick={handleOpenAdd} className="mt-4 gap-2">
              <UserPlus className="w-4 h-4" />
              Add First Moderator
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <AnimatePresence>
            {filteredModerators.map((mod) => (
              <motion.div
                key={mod.id}
                layout
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className={`bg-card border rounded-2xl p-5 shadow-sm transition-all duration-200 flex flex-col justify-between ${
                  mod.isActive
                    ? "border-border hover:border-primary/40 hover:shadow-md"
                    : "border-border/50 opacity-60 bg-muted/20"
                }`}
              >
                <div>
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary font-bold flex items-center justify-center text-sm border border-primary/20 shrink-0">
                        {mod.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <h4 className="font-bold text-foreground text-sm line-clamp-1">{mod.name}</h4>
                        <p className="text-xs text-muted-foreground line-clamp-1">{mod.email}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Switch
                        checked={mod.isActive}
                        onCheckedChange={() => handleToggleStatus(mod)}
                        title={mod.isActive ? "Active (click to deactivate)" : "Inactive"}
                      />
                    </div>
                  </div>

                  {/* Role Title Badge */}
                  <div className="flex items-center justify-between mb-4">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-lg bg-secondary/15 text-secondary-foreground border border-secondary/30">
                      🛡️ {mod.roleTitle}
                    </span>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                        mod.isActive
                          ? "bg-emerald-500/10 text-emerald-600"
                          : "bg-destructive/10 text-destructive"
                      }`}
                    >
                      {mod.isActive ? "Active" : "Inactive"}
                    </span>
                  </div>

                  {/* Allowed Sections Badges */}
                  <div className="mb-4">
                    <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-2">
                      Allowed Sections ({mod.allowedSections?.length || 0})
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {mod.allowedSections?.map((secKey) => {
                        const secMeta = ADMIN_SECTIONS.find((s) => s.key === secKey);
                        const Icon = secMeta ? SECTION_ICONS[secMeta.iconName] || Shield : Shield;
                        return (
                          <span
                            key={secKey}
                            className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md border ${
                              secMeta?.isSensitive
                                ? "bg-amber-500/10 text-amber-600 border-amber-500/30"
                                : "bg-muted/80 text-foreground border-border"
                            }`}
                          >
                            <Icon className="w-3 h-3" />
                            {secMeta?.title || secKey}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Actions Footer */}
                <div className="pt-3 border-t border-border flex items-center justify-between gap-2 mt-auto">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 px-2 text-xs gap-1 text-muted-foreground hover:text-foreground"
                    onClick={() => handleCopyCredentials(mod)}
                    title="Copy login instructions"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Copy Link
                  </Button>

                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-primary"
                      onClick={() => {
                        setSelectedModerator(mod);
                        setNewPassword("");
                        setIsPasswordResetOpen(true);
                      }}
                      title="Reset password"
                    >
                      <Key className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-foreground"
                      onClick={() => handleOpenEdit(mod)}
                      title="Edit"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-destructive"
                      onClick={() => {
                        setSelectedModerator(mod);
                        setIsDeleteDialogOpen(true);
                      }}
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* Add / Edit Moderator Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold font-display flex items-center gap-2">
              {formId ? <Edit className="w-5 h-5 text-primary" /> : <UserPlus className="w-5 h-5 text-primary" />}
              {formId ? "Edit Moderator" : "Add New Moderator"}
            </DialogTitle>
            <DialogDescription>
              Enter volunteer details and choose which sections they can access.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveModerator} className="space-y-5 pt-2">
            {/* Basic Info Inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="mod-name" className="text-xs font-semibold">
                  Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="mod-name"
                  placeholder="e.g. Tanvir Hasan"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="mod-email" className="text-xs font-semibold">
                  Email Address <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="mod-email"
                  type="email"
                  placeholder="example@gmail.com"
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="mod-role" className="text-xs font-semibold">
                  Role Title <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="mod-role"
                  placeholder="e.g. Reels Moderator / Gate Verifier"
                  value={formRoleTitle}
                  onChange={(e) => setFormRoleTitle(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="mod-pass" className="text-xs font-semibold">
                  {formId ? "New Password (optional)" : "Login Password *" }
                </Label>
                <div className="relative">
                  <Input
                    id="mod-pass"
                    type={showPassword ? "text" : "password"}
                    placeholder={formId ? "Leave blank to keep current password" : "Enter a strong password"}
                    value={formPassword}
                    onChange={(e) => setFormPassword(e.target.value)}
                    required={!formId}
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>

            {/* 1-Click Role Presets */}
            <div className="space-y-2 pt-2 border-t border-border">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-primary" />
                  1-Click Role Presets
                </Label>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {ROLE_PRESETS.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => handleApplyPreset(preset)}
                    className={`flex items-center gap-2 p-2.5 rounded-xl border text-left text-xs font-semibold transition-all hover:scale-[1.02] active:scale-[0.98] ${preset.badgeColor}`}
                  >
                    <preset.icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{preset.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Section Checkboxes */}
            <div className="space-y-3 pt-2 border-t border-border">
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                    Allowed Sections ({formAllowedSections.length}/{ADMIN_SECTIONS.length})
                  </Label>
                  <p className="text-[11px] text-muted-foreground">
                    This moderator will only have access to the checked sections.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 text-[11px] px-2 text-primary"
                    onClick={handleSelectAll}
                  >
                    Select All
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 text-[11px] px-2 text-muted-foreground"
                    onClick={handleDeselectAll}
                  >
                    Clear All
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {ADMIN_SECTIONS.map((section) => {
                  const isChecked = formAllowedSections.includes(section.key);
                  const Icon = SECTION_ICONS[section.iconName] || Shield;

                  return (
                    <div
                      key={section.key}
                      onClick={() => handleToggleSection(section.key)}
                      className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer select-none transition-all ${
                        isChecked
                          ? "bg-primary/5 border-primary/40 shadow-xs"
                          : "bg-card border-border hover:bg-muted/30"
                      }`}
                    >
                      <div
                        className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 mt-0.5 border transition-colors ${
                          isChecked
                            ? "bg-primary border-primary text-primary-foreground"
                            : "border-muted-foreground/30 bg-background"
                        }`}
                      >
                        {isChecked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 mb-0.5">
                          <Icon className="w-3.5 h-3.5 text-primary shrink-0" />
                          <span className="text-xs font-bold text-foreground">
                            {section.title}
                          </span>
                          {section.isSensitive && (
                            <Badge
                              variant="outline"
                              className="text-[9px] px-1 py-0 bg-amber-500/10 text-amber-600 border-amber-500/30"
                            >
                              Sensitive
                            </Badge>
                          )}
                        </div>
                        <p className="text-[11px] text-muted-foreground line-clamp-1">
                          {section.description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Active Toggle */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-muted/40 border border-border">
              <div>
                <Label className="text-xs font-bold">Account Status</Label>
                <p className="text-[11px] text-muted-foreground">
                  When active, this moderator can sign in to the admin panel.
                </p>
              </div>
              <Switch checked={formIsActive} onCheckedChange={setFormIsActive} />
            </div>

            <DialogFooter className="gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsDialogOpen(false)}
                disabled={isSaving}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSaving} className="gap-2">
                {isSaving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                {formId ? "Save Changes" : "Create Moderator"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Password Reset Dialog */}
      <Dialog open={isPasswordResetOpen} onOpenChange={setIsPasswordResetOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold font-display flex items-center gap-2">
              <Key className="w-5 h-5 text-primary" />
              Reset Password
            </DialogTitle>
            <DialogDescription>
              Set a new password for {selectedModerator?.name} ({selectedModerator?.email}).
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">New Password</Label>
              <Input
                type="text"
                placeholder="e.g. ju52@secret2027"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
              <p className="text-[11px] text-muted-foreground">
                Save the password and share it securely with the moderator.
              </p>
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setIsPasswordResetOpen(false)}
              disabled={isSaving}
            >
              Cancel
            </Button>
            <Button onClick={handleResetPassword} disabled={isSaving || !newPassword.trim()}>
              {isSaving ? <RefreshCw className="w-4 h-4 animate-spin" /> : "Save Password"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold font-display text-destructive flex items-center gap-2">
              <AlertCircle className="w-5 h-5" />
              Delete Moderator?
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to remove{" "}
              <strong className="text-foreground">{selectedModerator?.name}</strong> from the moderators list? They will no longer be able to sign in to the admin panel.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => setIsDeleteDialogOpen(false)}
              disabled={isSaving}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteModerator}
              disabled={isSaving}
              className="gap-2"
            >
              {isSaving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
              Yes, Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
