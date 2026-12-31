import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { TSHIRT_SIZES } from "@/lib/constants";
import {
  CheckCircle,
  Upload,
  Phone,
  CreditCard,
  ChevronLeft,
  ChevronRight,
  User,
  Camera,
  Loader2,
  XCircle,
  Copy,
  Check,
  GraduationCap,
  Sparkles,
  AlertTriangle,
  Ruler,
  Lock,
  Search,
  Building2,
  Info,
  HelpCircle,
  MessageCircle,
  PhoneCall,
  Edit3,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import initialVoters from "@/data/voters.json";
import { fetchAllBatch52Students } from "@/utils/studentDataService";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

const TSHIRT_SIZE_DETAILS = [
  { size: "S", chest: "36\"", length: "26\"", label: "Small (S)" },
  { size: "M", chest: "38\"", length: "27\"", label: "Medium (M)" },
  { size: "L", chest: "40\"", length: "28\"", label: "Large (L - Regular Fit)" },
  { size: "XL", chest: "42\"", length: "29\"", label: "Extra Large (XL)" },
  { size: "XXL", chest: "44\"", length: "30\"", label: "Double XL (XXL)" },
  { size: "3XL", chest: "46\"", length: "31\"", label: "Triple XL (3XL)" },
];

const STEPS = [
  { id: 1, label: "Personal", icon: User },
  { id: 2, label: "Photo", icon: Camera },
  { id: 3, label: "Payment", icon: CreditCard },
];

const compressImage = (file: File): Promise<File> => {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 800;
        const MAX_HEIGHT = 800;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }
        
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);
        
        canvas.toBlob((blob) => {
          if (blob) {
            resolve(new File([blob], file.name.replace(/\.[^/.]+$/, "") + ".jpg", {
              type: 'image/jpeg',
              lastModified: Date.now()
            }));
          } else {
            resolve(file);
          }
        }, 'image/jpeg', 0.8);
      };
    };
  });
};

export default function RegisterPage() {
  const { toast } = useToast();
  const { data: settings, isLoading: settingsLoading } = useSiteSettings();
  const [step, setStep] = useState(1);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [form, setForm] = useState({
    name: "",
    roll: "",
    phone: "",
    department: "",
    hall: "",
    tshirtSize: "",
    paymentMethod: "bkash" as "bkash" | "nagad",
    txId: "",
    senderNumber: "",
  });

  const [isInstantlyVerified, setIsInstantlyVerified] = useState(false);
  const [txVerification, setTxVerification] = useState<{
    checking: boolean;
    found: boolean;
    amount?: number;
    alreadyMatched?: boolean;
  } | null>(null);
  const [copiedNumber, setCopiedNumber] = useState(false);

  // 52nd Batch Student Autofill & Verification States
  const [studentsList, setStudentsList] = useState<{
    name: string;
    department: string;
    hall: string;
    roll: string;
    reg: string;
  }[]>(() =>
    (initialVoters as any[]).map((v) => ({
      name: v.name || "",
      department: v.dept || "",
      hall: v.hall || "",
      roll: String(v.rollNo || "").trim(),
      reg: String(v.regNo || "").trim(),
    }))
  );
  const [matchedStudent, setMatchedStudent] = useState<{
    name: string;
    department: string;
    hall: string;
    roll: string;
    reg: string;
  } | null>(null);
  const [isAutoFilled, setIsAutoFilled] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [alreadyRegistered, setAlreadyRegistered] = useState<{
    checking: boolean;
    registered: boolean;
    existingName?: string;
    status?: string;
  } | null>(null);

  // Helpline & Data Correction State
  const [correctionModalOpen, setCorrectionModalOpen] = useState(false);
  const [correctionForm, setCorrectionForm] = useState({
    issueType: "hall",
    details: "",
    contactPhone: "",
  });

  const helplineNumber = settings?.bkash_number || "01700000000";
  const rawNum = helplineNumber.replace(/[^0-9]/g, "");
  const waNum = rawNum.startsWith("88")
    ? rawNum
    : `88${rawNum.startsWith("0") ? rawNum : "0" + rawNum}`;

  const currentRollText = form.roll || "Not specified";
  const currentNameText = form.name || matchedStudent?.name || "Not specified";
  const currentDeptText = form.department || matchedStudent?.department || "Not specified";
  const currentHallText = form.hall || matchedStudent?.hall || "Not specified";

  const waMessage = `Assalamu Alaikum Admin,\nI am a student of Jahangirnagar University 52nd Batch.\n🎓 Class Roll: ${currentRollText}\n👤 Name: ${currentNameText}\n🏛️ Department: ${currentDeptText}\n🏠 Hall: ${currentHallText}\n\n⚠️ Issue: My database record needs correction. Please update it from the admin panel.`;

  const whatsappHelplineUrl = `https://wa.me/${waNum}?text=${encodeURIComponent(waMessage)}`;

  const handleCopyNumber = () => {
    const num = form.paymentMethod === "bkash" ? settings?.bkash_number : settings?.nagad_number;
    if (num) {
      navigator.clipboard.writeText(num);
      setCopiedNumber(true);
      toast({ title: "Number copied! 📋", description: `${num} copied to clipboard.` });
      setTimeout(() => setCopiedNumber(false), 2000);
    }
  };

  useEffect(() => {
    // Fetch fresh 52nd batch student list in background & subscribe to Realtime Admin changes
    fetchAllBatch52Students()
      .then((data) => {
        if (data && data.length > 0) {
          setStudentsList(
            data.map((d) => ({
              name: d.name || "",
              department: d.department || "",
              hall: d.hall || "",
              roll: String(d.roll_no || "").trim(),
              reg: String(d.reg_no || "").trim(),
            }))
          );
        }
      })
      .catch((err) => console.warn("Failed to fetch fresh students from Supabase", err));

    // Realtime WebSocket channel for instant auto-sync when Admin updates any student record
    const channel = supabase
      .channel("register_page_batch52_live_sync")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "batch52_students" },
        (payload) => {
          if (payload.eventType === "UPDATE" && payload.new) {
            const u: any = payload.new;
            const updatedRoll = String(u.roll_no || "").trim();
            const updatedStudent = {
              name: u.name || "",
              department: u.department || "",
              hall: u.hall || "",
              roll: updatedRoll,
              reg: String(u.reg_no || "").trim(),
            };

            setStudentsList((prev) =>
              prev.map((s) => (s.roll === updatedRoll ? updatedStudent : s))
            );

            // If the user currently has this student's roll typed in the form!
            setForm((prev) => {
              if (prev.roll.trim() === updatedRoll) {
                toast({
                  title: "Database Updated! ✨",
                  description: `Your details (${updatedStudent.name}) were synced live from the admin panel.`,
                });
                return {
                  ...prev,
                  name: updatedStudent.name,
                  department: updatedStudent.department,
                  hall: updatedStudent.hall,
                };
              }
              return prev;
            });

            setMatchedStudent((curr) => {
              if (curr && curr.roll === updatedRoll) {
                return updatedStudent;
              }
              return curr;
            });
          } else if (payload.eventType === "INSERT" && payload.new) {
            const n: any = payload.new;
            const newStudent = {
              name: n.name || "",
              department: n.department || "",
              hall: n.hall || "",
              roll: String(n.roll_no || "").trim(),
              reg: String(n.reg_no || "").trim(),
            };
            setStudentsList((prev) => [
              ...prev.filter((s) => s.roll !== newStudent.roll),
              newStudent,
            ]);
          } else if (payload.eventType === "DELETE" && payload.old) {
            const d: any = payload.old;
            const deletedRoll = String(d.roll_no || "").trim();
            setStudentsList((prev) => prev.filter((s) => s.roll !== deletedRoll));
            setForm((prev) => {
              if (prev.roll.trim() === deletedRoll) {
                return { ...prev, department: "", hall: "" };
              }
              return prev;
            });
            setMatchedStudent((curr) => (curr && curr.roll === deletedRoll ? null : curr));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  // Live Auto-fill and Duplicate Registration Check on Roll Change
  useEffect(() => {
    const cleanRoll = form.roll.trim();
    if (!cleanRoll) {
      setMatchedStudent(null);
      setIsAutoFilled(false);
      setAlreadyRegistered(null);
      setForm((prev) => ({
        ...prev,
        department: "",
        hall: "",
      }));
      return;
    }

    // Match by class roll or registration number (if 6+ digits)
    const match = studentsList.find(
      (s) => s.roll === cleanRoll || (cleanRoll.length >= 6 && s.reg === cleanRoll)
    );

    if (match) {
      setMatchedStudent(match);
      setIsAutoFilled(true);

      // Auto-populate form fields strictly from verified database record
      setForm((prev) => ({
        ...prev,
        name: match.name,
        department: match.department,
        hall: match.hall,
        roll: match.roll,
      }));

      // Clear any previous validation errors for auto-filled fields
      setErrors((prev) => ({
        ...prev,
        roll: "",
        name: "",
        department: "",
        hall: "",
      }));

      // Check if this roll has already been registered in registrations table
      setAlreadyRegistered({ checking: true, registered: false });
      const timer = setTimeout(async () => {
        try {
          const { data: rpcRows, error: rpcErr } = await supabase.rpc("check_roll_registered", {
            p_roll: match.roll,
          });
          const rpcMatch = Array.isArray(rpcRows) ? rpcRows[0] : rpcRows;
          if (!rpcErr && rpcMatch) {
            setAlreadyRegistered({
              checking: false,
              registered: Boolean(rpcMatch.is_registered),
              existingName: rpcMatch.existing_name || undefined,
              status: rpcMatch.status || undefined,
            });
            return;
          }

          const { data } = await supabase
            .from("registrations")
            .select("id, name, roll, status")
            .eq("roll", match.roll)
            .maybeSingle();

          if (data) {
            setAlreadyRegistered({
              checking: false,
              registered: true,
              existingName: data.name,
              status: data.status,
            });
          } else {
            setAlreadyRegistered({ checking: false, registered: false });
          }
        } catch (e) {
          setAlreadyRegistered(null);
        }
      }, 350);

      return () => clearTimeout(timer);
    } else {
      setMatchedStudent(null);
      setIsAutoFilled(false);
      setForm((prev) => ({
        ...prev,
        department: "",
        hall: "",
      }));

      if (cleanRoll.length >= 2) {
        setAlreadyRegistered({ checking: true, registered: false });
        const timer = setTimeout(async () => {
          try {
            const { data: rpcRows, error: rpcErr } = await supabase.rpc("check_roll_registered", {
              p_roll: cleanRoll,
            });
            const rpcMatch = Array.isArray(rpcRows) ? rpcRows[0] : rpcRows;
            if (!rpcErr && rpcMatch) {
              setAlreadyRegistered({
                checking: false,
                registered: Boolean(rpcMatch.is_registered),
                existingName: rpcMatch.existing_name || undefined,
                status: rpcMatch.status || undefined,
              });
              return;
            }

            const { data } = await supabase
              .from("registrations")
              .select("id, name, roll, status")
              .eq("roll", cleanRoll)
              .maybeSingle();

            if (data) {
              setAlreadyRegistered({
                checking: false,
                registered: true,
                existingName: data.name,
                status: data.status,
              });
            } else {
              setAlreadyRegistered({ checking: false, registered: false });
            }
          } catch (e) {
            setAlreadyRegistered(null);
          }
        }, 400);

        return () => clearTimeout(timer);
      } else {
        setAlreadyRegistered(null);
      }
    }
  }, [form.roll, studentsList]);

  // Debounced auto-check for TrxID against bKash transactions
  useEffect(() => {
    const cleanTx = form.txId.trim().toUpperCase();
    if (cleanTx.length < 8) {
      setTxVerification(null);
      return;
    }

    setTxVerification({ checking: true, found: false });
    const timer = setTimeout(async () => {
      try {
        const { data: rpcRows, error: rpcErr } = await supabase.rpc("verify_bkash_trx", {
          p_trx_id: cleanTx,
        });
        const rpcMatch = Array.isArray(rpcRows) ? rpcRows[0] : rpcRows;
        if (!rpcErr && rpcMatch) {
          if (rpcMatch.found) {
            setTxVerification({
              checking: false,
              found: true,
              amount: rpcMatch.amount ?? undefined,
              alreadyMatched: Boolean(rpcMatch.already_matched),
            });
          } else {
            setTxVerification({ checking: false, found: false });
          }
          return;
        }

        const { data } = await supabase
          .from("bkash_transactions")
          .select("amount, status")
          .eq("trx_id", cleanTx)
          .maybeSingle();

        if (data) {
          setTxVerification({
            checking: false,
            found: true,
            amount: data.amount,
            alreadyMatched: data.status === "matched",
          });
        } else {
          setTxVerification({ checking: false, found: false });
        }
      } catch (err) {
        setTxVerification(null);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [form.txId]);

  const set = (key: string, value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: "" }));
  };

  const handlePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Optional early check for insanely large files to avoid browser crash
    if (file.size > 50 * 1024 * 1024) {
      toast({ title: "Image is too large (50MB+)", variant: "destructive" });
      return;
    }

    try {
      const compressedFile = await compressImage(file);
      setPhoto(compressedFile);
      setPhotoPreview(URL.createObjectURL(compressedFile));
    } catch (err) {
      setPhoto(file);
      setPhotoPreview(URL.createObjectURL(file));
    }
  };

  const validateStep1 = () => {
    const errs: Record<string, string> = {};
    if (!form.name.trim()) errs.name = "Please enter your name";
    const rollNum = parseInt(form.roll);
    if (!form.roll || isNaN(rollNum) || rollNum < 1 || rollNum > 9999) {
      errs.roll = "Enter a valid roll number (1-9999)";
    } else if (!matchedStudent) {
      errs.roll = "Roll not found in the 52nd Batch list. Please contact the helpline below.";
    } else if (alreadyRegistered?.registered) {
      errs.roll = "This roll number is already registered";
    }
    if (!form.phone || !/^01\d{9}$/.test(form.phone)) errs.phone = "Enter a valid 11-digit phone number";
    if (!form.department) errs.department = "Enter a valid roll to load department";
    if (!form.hall) errs.hall = "Enter a valid roll to load hall";
    if (!form.tshirtSize) errs.tshirtSize = "Please select a T-shirt size";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const validateStep3 = () => {
    const errs: Record<string, string> = {};
    if (!form.txId.trim()) errs.txId = "Please enter the Transaction ID";
    if (!form.senderNumber || !/^01\d{9}$/.test(form.senderNumber)) errs.senderNumber = "Enter a valid sender number";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const nextStep = () => {
    if (step === 1 && !validateStep1()) return;
    if (step < 3) setStep(step + 1);
  };

  const prevStep = () => {
    if (step > 1) setStep(step - 1);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateStep3()) return;
    setSubmitting(true);

    try {
      let photoUrl: string | null = null;

      // Upload photo if provided (ImgBB with Supabase Storage fallback)
      if (photo) {
        const formData = new FormData();
        formData.append("image", photo);
        const apiKey = "85164bf284c589b1ac8c2f2408fdc3f5";

        try {
          const res = await fetch(`https://api.imgbb.com/1/upload?key=${apiKey}`, {
            method: "POST",
            body: formData,
          });
          const imgbbData = await res.json();
          if (imgbbData?.success && imgbbData.data?.url) {
            photoUrl = imgbbData.data.url;
          }
        } catch (imgbbErr) {
          console.warn("ImgBB upload failed, trying Supabase storage fallback...", imgbbErr);
        }

        // Resilient Fallback: If ImgBB was rate-limited or unavailable, save directly to Supabase storage
        if (!photoUrl) {
          try {
            const fileName = `student_${Date.now()}_${form.roll.replace(/[^a-zA-Z0-9]/g, "")}.jpg`;
            const { data: storageData, error: storageErr } = await supabase.storage
              .from("photos")
              .upload(fileName, photo, { contentType: "image/jpeg", upsert: true });

            if (!storageErr && storageData) {
              const { data: pubData } = supabase.storage.from("photos").getPublicUrl(fileName);
              photoUrl = pubData.publicUrl;
            }
          } catch (storageErr) {
            console.warn("Supabase Storage fallback failed:", storageErr);
          }
        }
      }

      const cleanTx = form.txId.trim().toUpperCase();

      // Insert registration with normalized TrxID
      const { data: insertedReg, error } = await supabase.from("registrations").insert({
        name: form.name.trim(),
        roll: form.roll.trim(),
        phone: form.phone.trim(),
        department: form.department,
        hall: form.hall,
        tshirt_size: form.tshirtSize,
        payment_method: form.paymentMethod,
        tx_id: cleanTx,
        sender_number: form.senderNumber.trim(),
        photo_url: photoUrl,
      }).select("id, status").maybeSingle();

      // Automatically add the uploaded photo to the public gallery
      if (photoUrl && !error) {
        await supabase.from("gallery_photos").insert({
          url: photoUrl,
          caption: `${form.name} (${form.department})`
        });
      }

      if (error) {
        if (error.code === "23505") {
          toast({ title: "This roll number is already registered", variant: "destructive" });
        } else {
          toast({ title: "Registration failed", description: error.message, variant: "destructive" });
        }
        setSubmitting(false);
        return;
      }

      if (insertedReg?.status === "verified") {
        setIsInstantlyVerified(true);
      }

      setSubmitted(true);
    } catch (err) {
      toast({ title: "Something went wrong", variant: "destructive" });
      setSubmitting(false);
    }
  };

  if (settingsLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (settings && !settings.registration_open) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center pb-20 md:pb-0 px-4">
        <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-center p-8">
          <XCircle className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
          <h2 className="font-display text-2xl font-bold mb-2">Registration Closed</h2>
          <p className="text-muted-foreground text-sm">Registrations are currently closed. Please check back later.</p>
        </motion.div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center pb-20 md:pb-0 px-4">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="text-center p-8"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", delay: 0.2 }}
            className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-secondary/10"
          >
            <CheckCircle className="h-10 w-10 text-secondary" />
          </motion.div>
          <h2 className="font-display text-2xl font-bold mb-2">Registration Complete! 🎉</h2>
          {isInstantlyVerified ? (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="my-4 p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-center max-w-sm mx-auto"
            >
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500 text-white font-bold text-xs mb-2 shadow-sm">
                <CheckCircle className="h-3.5 w-3.5" /> Instantly Verified!
              </span>
              <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                Your bKash merchant transaction was matched automatically.
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Your ID card is ready on the Status page.
              </p>
            </motion.div>
          ) : (
            <p className="text-muted-foreground text-sm max-w-sm mx-auto my-3">
              Your payment will be verified automatically once the SMS reaches our server.<br />
              Check your status using <strong className="font-mono">Roll: {form.roll}</strong>.
            </p>
          )}
        </motion.div>
      </div>
    );
  }

  const inputClass =
    "w-full rounded-xl border bg-card px-4 py-3 text-sm font-body placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 transition-all";
  const labelClass = "block text-sm font-semibold mb-1.5";
  const errorClass = "text-xs text-destructive mt-1 font-medium";

  return (
    <div className="container max-w-lg py-6 pb-24 md:pb-8 px-4">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="font-display text-2xl font-bold mb-1">Registration</h1>
        <p className="text-muted-foreground text-sm mb-5 font-body">Fill out the form below to join Batch Day</p>

        {/* Stepper */}
        <div className="flex items-center justify-between mb-6 px-2">
          {STEPS.map((s, i) => {
            const active = step === s.id;
            const done = step > s.id;
            return (
              <div key={s.id} className="flex items-center">
                <div className="flex flex-col items-center">
                  <div className={`flex h-10 w-10 items-center justify-center rounded-full text-sm font-bold transition-all ${
                    done ? "bg-secondary text-secondary-foreground" :
                    active ? "bg-primary text-primary-foreground shadow-md" :
                    "bg-muted text-muted-foreground"
                  }`}>
                    {done ? <CheckCircle className="h-5 w-5" /> : <s.icon className="h-4 w-4" />}
                  </div>
                  <span className={`text-[10px] mt-1 font-semibold ${active ? "text-primary" : "text-muted-foreground"}`}>
                    {s.label}
                  </span>
                </div>
                {i < STEPS.length - 1 && (
                  <div className={`w-12 sm:w-20 h-0.5 mx-2 rounded-full transition-colors ${
                    step > s.id ? "bg-secondary" : "bg-border"
                  }`} />
                )}
              </div>
            );
          })}
        </div>

        <form onSubmit={handleSubmit}>
          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="rounded-2xl bg-surface p-5 space-y-4 shadow-sm border border-border/50"
              >
                <div className="flex items-center justify-between pb-2 border-b border-border/40">
                  <h3 className="font-display font-semibold text-sm text-foreground uppercase tracking-wider flex items-center gap-2">
                    <User className="h-4 w-4 text-primary" /> Personal Details
                  </h3>
                  <span className="text-[11px] font-bold text-primary bg-primary/10 px-2.5 py-0.5 rounded-full border border-primary/20">
                    52nd Batch
                  </span>
                </div>

                {/* Helpful info callout */}
                <div className="p-3 rounded-xl bg-primary/5 border border-primary/20 flex items-start gap-2.5">
                  <Sparkles className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Enter your <strong className="text-foreground font-bold">Class Roll Number</strong> to auto-fill your name, department, and residential hall!
                  </p>
                </div>

                {/* Roll Number Input (Prominent & First) */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className={labelClass + " mb-0"}>Class Roll Number *</label>
                    <span className="text-[11px] text-muted-foreground font-mono">e.g., 1227</span>
                  </div>
                  <div className="relative">
                    <GraduationCap className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <input
                      className={`${inputClass} pl-10 font-mono text-base font-bold ${
                        errors.roll || alreadyRegistered?.registered
                          ? "border-destructive ring-destructive/20"
                          : matchedStudent
                          ? "border-emerald-500/50 bg-emerald-500/5"
                          : "border-input"
                      }`}
                      placeholder="Enter your roll number"
                      value={form.roll}
                      onChange={(e) => set("roll", e.target.value.replace(/[^0-9]/g, "").slice(0, 10))}
                    />
                    {alreadyRegistered?.checking && (
                      <Loader2 className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-primary" />
                    )}
                  </div>
                  {errors.roll && <p className={errorClass}>{errors.roll}</p>}

                  {/* Case 1: Verified Batch 52 Student Card */}
                  {matchedStudent && !alreadyRegistered?.registered && (
                    <motion.div
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mt-2.5 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-sm">
                          ✓
                        </div>
                        <div>
                          <p className="text-xs font-bold text-emerald-950 dark:text-emerald-200">
                            {matchedStudent.name}
                          </p>
                          <p className="text-[11px] text-emerald-800/80 dark:text-emerald-300/80 font-mono">
                            Reg: {matchedStudent.reg} • 52nd Batch Verified
                          </p>
                        </div>
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                        Verified 🎓
                      </span>
                    </motion.div>
                  )}

                  {/* Case 2: Already Registered Warning Card */}
                  {alreadyRegistered?.registered && (
                    <motion.div
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mt-2.5 p-3.5 rounded-xl bg-destructive/10 border border-destructive/30 space-y-2.5"
                    >
                      <div className="flex items-start gap-2.5 text-destructive">
                        <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                        <div>
                          <p className="text-xs font-bold">
                            Roll <span className="font-mono">({form.roll})</span> is already registered!
                          </p>
                          {alreadyRegistered.existingName && (
                            <p className="text-[11px] text-muted-foreground mt-0.5">
                              Registered under: <strong className="text-foreground">{alreadyRegistered.existingName}</strong>
                            </p>
                          )}
                        </div>
                      </div>
                      <Button
                        asChild
                        size="sm"
                        variant="outline"
                        className="w-full text-xs font-bold border-destructive/30 hover:bg-destructive/10 text-destructive gap-1.5 h-8.5 rounded-xl"
                      >
                        <Link to="/status">
                          <Search className="w-3.5 h-3.5" /> View Registration Status & ID Card
                        </Link>
                      </Button>
                    </motion.div>
                  )}

                  {/* Case 3: Roll typed (3+ digits) but not in Batch 52 list */}
                  {!matchedStudent && form.roll.length >= 3 && !alreadyRegistered?.checking && !alreadyRegistered?.registered && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="mt-2 p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-900 dark:text-amber-200 text-xs flex items-center gap-2"
                    >
                      <Info className="w-4 h-4 shrink-0 text-amber-600" />
                      <span>Roll not found in the official list. If your roll is correct, please contact the helpline below.</span>
                    </motion.div>
                  )}
                </div>

                {/* Name Input */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className={labelClass + " mb-0"}>Full Name *</label>
                    {isAutoFilled && (
                      <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                        <Check className="w-3 h-3" /> Auto-filled
                      </span>
                    )}
                  </div>
                  <input
                    className={`${inputClass} ${errors.name ? "border-destructive ring-destructive/20" : "border-input"}`}
                    placeholder="e.g., MD. RAHIM AHMED"
                    value={form.name}
                    onChange={(e) => set("name", e.target.value)}
                  />
                  {errors.name && <p className={errorClass}>{errors.name}</p>}
                </div>

                {/* Phone Input */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className={labelClass + " mb-0"}>Phone Number *</label>
                    <span className="text-[11px] text-muted-foreground font-mono">11 digits</span>
                  </div>
                  <div className="relative">
                    <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <input
                      className={`${inputClass} pl-10 font-mono ${errors.phone ? "border-destructive ring-destructive/20" : "border-input"}`}
                      placeholder="01XXXXXXXXX"
                      value={form.phone}
                      onChange={(e) => set("phone", e.target.value.replace(/[^0-9]/g, "").slice(0, 11))}
                    />
                  </div>
                  {errors.phone && <p className={errorClass}>{errors.phone}</p>}
                </div>

                {/* Department (Strictly Locked / Read-only) */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className={labelClass + " mb-0"}>Department *</label>
                    <span className="text-[11px] text-muted-foreground flex items-center gap-1 font-medium">
                      <Lock className="w-3 h-3 text-muted-foreground" /> Official Database
                    </span>
                  </div>
                  <div
                    className={`w-full rounded-xl border px-4 py-3 text-sm font-semibold flex items-center justify-between transition-colors ${
                      form.department
                        ? "border-emerald-500/30 bg-emerald-500/5 text-foreground"
                        : "border-input bg-muted/40 text-muted-foreground"
                    }`}
                  >
                    <div className="flex items-center gap-2 truncate">
                      <Building2
                        className={`w-4 h-4 shrink-0 ${
                          form.department ? "text-emerald-600" : "text-muted-foreground"
                        }`}
                      />
                      <span className="truncate">
                        {form.department || "Auto-loads when you enter your roll"}
                      </span>
                    </div>
                    {form.department && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 shrink-0">
                        Locked ✓
                      </span>
                    )}
                  </div>
                  {errors.department && <p className={errorClass}>{errors.department}</p>}
                </div>

                {/* Hall (Strictly Locked / Read-only) */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className={labelClass + " mb-0"}>Residential Hall *</label>
                    <span className="text-[11px] text-muted-foreground flex items-center gap-1 font-medium">
                      <Lock className="w-3 h-3 text-muted-foreground" /> Official Database
                    </span>
                  </div>
                  <div
                    className={`w-full rounded-xl border px-4 py-3 text-sm font-semibold flex items-center justify-between transition-colors ${
                      form.hall
                        ? "border-emerald-500/30 bg-emerald-500/5 text-foreground"
                        : "border-input bg-muted/40 text-muted-foreground"
                    }`}
                  >
                    <div className="flex items-center gap-2 truncate">
                      <Building2
                        className={`w-4 h-4 shrink-0 ${
                          form.hall ? "text-emerald-600" : "text-muted-foreground"
                        }`}
                      />
                      <span className="truncate">
                        {form.hall || "Auto-loads when you enter your roll"}
                      </span>
                    </div>
                    {form.hall && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 shrink-0">
                        Locked ✓
                      </span>
                    )}
                  </div>
                  {errors.hall && <p className={errorClass}>{errors.hall}</p>}
                </div>

                {/* T-Shirt Size with Size Guide Chart */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className={labelClass + " mb-0"}>T-Shirt Size *</label>
                    <button
                      type="button"
                      onClick={() => setSizeGuideOpen(true)}
                      className="text-xs font-bold text-primary hover:underline flex items-center gap-1 bg-primary/10 px-2.5 py-1 rounded-lg transition-colors"
                    >
                      <Ruler className="w-3.5 h-3.5" /> Size Chart
                    </button>
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    {TSHIRT_SIZES.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => set("tshirtSize", s)}
                        className={`px-5 py-2.5 rounded-xl border text-sm font-semibold transition-all ${
                          form.tshirtSize === s
                            ? "bg-primary text-primary-foreground border-primary scale-105 shadow-sm"
                            : "border-input bg-card hover:bg-muted active:scale-95"
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                  {errors.tshirtSize && <p className={errorClass}>{errors.tshirtSize}</p>}
                </div>

                {/* Database Correction & Admin Helpline Card */}
                <div className="rounded-2xl border border-primary/25 bg-gradient-to-br from-primary/5 via-card to-secondary/5 p-4 space-y-3 shadow-sm mt-5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm shrink-0">
                        <HelpCircle className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-foreground">
                          Error in your name, department, or hall?
                        </h4>
                        <p className="text-[11px] text-muted-foreground">
                          Updates from the admin panel sync live to your form!
                        </p>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-muted-foreground leading-relaxed">
                    If your name spelling, hall, or department is incorrect in the official database—or your roll is missing—just message the helpline. As soon as an admin fixes it, your screen updates via <strong>Live Auto-Sync</strong>.
                  </p>

                  <div className="flex flex-col sm:flex-row gap-2 pt-1">
                    {/* WhatsApp Button */}
                    <a
                      href={whatsappHelplineUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-sm active:scale-95 flex-1"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>Message Admin on WhatsApp</span>
                    </a>

                    {/* Quick Correction Request Modal Button */}
                    <button
                      type="button"
                      onClick={() => {
                        setCorrectionForm({
                          issueType: "hall",
                          details: "",
                          contactPhone: form.phone || "",
                        });
                        setCorrectionModalOpen(true);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-primary/30 bg-primary/10 hover:bg-primary/20 text-primary text-xs font-bold transition-all active:scale-95 flex-1"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Send Correction Request</span>
                    </button>
                  </div>
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="rounded-2xl bg-surface p-5 space-y-4"
              >
                <h3 className="font-display font-semibold text-sm text-muted-foreground uppercase tracking-wider">Photo Upload</h3>
                <p className="text-xs text-muted-foreground">Your photo will be featured in the Memory Gallery (optional)</p>
                <label className="flex flex-col items-center gap-3 rounded-xl border-2 border-dashed border-input p-8 cursor-pointer hover:border-primary/40 transition-colors active:bg-muted/50">
                  {photoPreview ? (
                    <motion.img
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      src={photoPreview}
                      alt="Preview"
                      className="h-40 w-40 rounded-xl object-cover shadow-card"
                    />
                  ) : (
                    <>
                      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
                        <Upload className="h-7 w-7 text-primary" />
                      </div>
                      <span className="text-sm text-muted-foreground font-medium">Select a photo</span>
                      <span className="text-xs text-muted-foreground">Any image size supported</span>
                    </>
                  )}
                  <input type="file" accept="image/*" className="hidden" onChange={handlePhoto} />
                </label>
                {photoPreview && (
                  <button
                    type="button"
                    onClick={() => { setPhoto(null); setPhotoPreview(null); }}
                    className="text-xs text-destructive font-semibold hover:underline"
                  >
                    Remove photo
                  </button>
                )}
              </motion.div>
            )}

            {step === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="rounded-2xl bg-surface p-5 space-y-4"
              >
                <h3 className="font-display font-semibold text-sm text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                  <CreditCard className="h-4 w-4" /> Payment Details
                </h3>
                <div className="flex gap-2">
                  {(["bkash", "nagad"] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => set("paymentMethod", m)}
                      className={`flex-1 py-3 rounded-xl border text-sm font-bold transition-all ${
                        form.paymentMethod === m
                          ? "bg-primary text-primary-foreground border-primary"
                          : "border-input bg-card hover:bg-muted active:scale-95"
                      }`}
                    >
                      {m === "bkash" ? "bKash" : "Nagad"}
                    </button>
                  ))}
                </div>
                <motion.div
                  layout
                  className="rounded-xl bg-card p-4 border border-border flex flex-col items-center justify-center gap-2"
                >
                  <div className="flex items-center justify-between w-full px-1">
                    <span className="text-xs text-muted-foreground font-medium">Send money to this number</span>
                    <span className="text-xs font-bold text-emerald-600 bg-emerald-500/10 px-2 py-0.5 rounded-full font-mono">
                      Fee: ৳{settings?.registration_fee || 252}
                    </span>
                  </div>
                  <div className="flex items-center justify-between w-full bg-muted/40 p-2.5 rounded-xl border border-border">
                    <span className="font-mono font-extrabold text-xl text-primary tracking-wide">
                      {form.paymentMethod === "bkash" ? settings?.bkash_number : settings?.nagad_number}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyNumber}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary text-xs font-bold transition-all active:scale-95"
                    >
                      {copiedNumber ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedNumber ? "Copied!" : "Copy Number"}
                    </button>
                  </div>
                  <p className="text-[11px] text-muted-foreground text-center">
                    Use <strong>Send Money</strong> from your bKash or Nagad app, then enter the TrxID below.
                  </p>
                </motion.div>
                <div>
                  <label className={labelClass}>Transaction ID (TrxID) *</label>
                  <input
                    className={`${inputClass} font-mono uppercase ${errors.txId ? "border-destructive ring-destructive/20" : "border-input"}`}
                    placeholder="e.g., 9A3F2K1L0P"
                    value={form.txId}
                    onChange={(e) => set("txId", e.target.value.toUpperCase())}
                  />
                  {errors.txId && <p className={errorClass}>{errors.txId}</p>}

                  {txVerification?.checking && (
                    <p className="text-xs text-muted-foreground flex items-center gap-1.5 mt-1.5 font-medium">
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" /> Checking TrxID on bKash server...
                    </p>
                  )}

                  {txVerification && !txVerification.checking && txVerification.found && !txVerification.alreadyMatched && (
                    <motion.div
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-400 text-xs font-semibold flex items-center gap-2 mt-2"
                    >
                      <CheckCircle className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      <span><span className="font-mono">৳{txVerification.amount}</span> payment confirmed! Submitting will verify you instantly.</span>
                    </motion.div>
                  )}

                  {txVerification && !txVerification.checking && txVerification.found && txVerification.alreadyMatched && (
                    <motion.div
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="p-2.5 rounded-xl bg-destructive/10 border border-destructive/30 text-destructive text-xs font-semibold flex items-center gap-2 mt-2"
                    >
                      <XCircle className="h-4 w-4 shrink-0" />
                      <span>Warning: This TrxID has already been used for another registration!</span>
                    </motion.div>
                  )}

                  {txVerification && !txVerification.checking && !txVerification.found && (
                    <p className="text-[11px] text-muted-foreground mt-1.5 flex items-center gap-1">
                      <span>ℹ️ Will be matched automatically once the SMS reaches the backend.</span>
                    </p>
                  )}
                </div>
                <div>
                  <label className={labelClass}>Sender Phone Number *</label>
                  <input
                    className={`${inputClass} font-mono ${errors.senderNumber ? "border-destructive ring-destructive/20" : "border-input"}`}
                    placeholder="01XXXXXXXXX"
                    value={form.senderNumber}
                    onChange={(e) => set("senderNumber", e.target.value.replace(/[^0-9]/g, "").slice(0, 11))}
                  />
                  {errors.senderNumber && <p className={errorClass}>{errors.senderNumber}</p>}
                </div>

                {/* Review Info Card before Submitting */}
                <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4 space-y-3 shadow-sm mt-4">
                  <div className="flex items-center justify-between pb-2 border-b border-border/50">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-primary" />
                      <span className="text-xs font-bold uppercase tracking-wider text-foreground">
                        Final Review
                      </span>
                    </div>
                    {photoPreview ? (
                      <img
                        src={photoPreview}
                        alt="Photo Preview"
                        className="w-8 h-8 rounded-full object-cover border border-primary/30"
                      />
                    ) : (
                      <span className="text-[11px] font-semibold text-primary">52nd Batch</span>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div>
                      <span className="text-[10px] text-muted-foreground block">Student Name</span>
                      <span className="font-bold text-foreground truncate block">{form.name || "-"}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-muted-foreground block">Roll & Reg</span>
                      <span className="font-mono font-bold text-foreground">
                        {form.roll} {matchedStudent?.reg ? `(${matchedStudent.reg})` : ""}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-muted-foreground block">Department</span>
                      <span className="font-semibold text-foreground truncate block">{form.department || "-"}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-muted-foreground block">Residential Hall</span>
                      <span className="font-semibold text-foreground truncate block">{form.hall || "-"}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-muted-foreground block">T-Shirt Size</span>
                      <span className="inline-block px-2 py-0.5 rounded-md bg-primary/15 text-primary font-bold text-xs">
                        {form.tshirtSize || "-"}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-muted-foreground block">Fee & Method</span>
                      <span className="font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                        ৳{settings?.registration_fee || 252} ({form.paymentMethod === "bkash" ? "bKash" : "Nagad"})
                      </span>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Navigation */}
          <div className="flex gap-3 mt-5">
            {step > 1 && (
              <button
                type="button"
                onClick={prevStep}
                disabled={submitting}
                className="flex items-center gap-1.5 px-5 py-3 rounded-xl border border-input bg-card font-display font-semibold text-sm hover:bg-muted transition-colors active:scale-[0.98] disabled:opacity-50"
              >
                <ChevronLeft className="h-4 w-4" />
                Back
              </button>
            )}
            {step < 3 ? (
              <button
                type="button"
                onClick={nextStep}
                className="flex-1 flex items-center justify-center gap-1.5 py-3 rounded-xl bg-primary text-primary-foreground font-display font-bold text-sm transition-all hover:scale-[1.02] active:scale-[0.98] shadow-md"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={submitting || !!alreadyRegistered?.registered}
                className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-xl bg-accent text-accent-foreground font-display font-bold text-base transition-all hover:scale-[1.02] active:scale-[0.98] shadow-lg disabled:opacity-50 disabled:hover:scale-100 cursor-pointer disabled:cursor-not-allowed"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Submitting...
                  </>
                ) : alreadyRegistered?.registered ? (
                  "Already Registered ⚠️"
                ) : (
                  "Submit Registration 🚀"
                )}
              </button>
            )}
          </div>
        </form>
      </motion.div>

      {/* T-Shirt Size Guide Dialog Modal */}
      <Dialog open={sizeGuideOpen} onOpenChange={setSizeGuideOpen}>
        <DialogContent className="rounded-3xl max-w-md p-6">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold font-display flex items-center gap-2">
              <Ruler className="w-5 h-5 text-primary" />
              <span>T-Shirt Size Guide (JU 52nd Batch)</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Measurements in inches are listed below. Click any row to select that size.
            </DialogDescription>
          </DialogHeader>

          <div className="mt-3 overflow-hidden rounded-2xl border border-border">
            <table className="w-full text-xs text-left">
              <thead className="bg-muted font-bold text-muted-foreground border-b border-border">
                <tr>
                  <th className="py-2.5 px-3">Size</th>
                  <th className="py-2.5 px-3">Chest</th>
                  <th className="py-2.5 px-3">Length</th>
                  <th className="py-2.5 px-3 text-right">Select</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {TSHIRT_SIZE_DETAILS.map((item) => (
                  <tr
                    key={item.size}
                    onClick={() => {
                      set("tshirtSize", item.size);
                      setSizeGuideOpen(false);
                      toast({ title: `T-shirt size "${item.size}" selected! 👕` });
                    }}
                    className={`cursor-pointer transition-colors hover:bg-primary/5 ${
                      form.tshirtSize === item.size ? "bg-primary/10 font-bold" : ""
                    }`}
                  >
                    <td className="py-2.5 px-3 font-bold text-foreground">
                      <span className="px-2 py-0.5 rounded bg-muted font-mono">{item.size}</span>
                      <span className="text-[10px] text-muted-foreground ml-1.5 font-normal">({item.label})</span>
                    </td>
                    <td className="py-2.5 px-3 font-mono">{item.chest}</td>
                    <td className="py-2.5 px-3 font-mono">{item.length}</td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        type="button"
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                          form.tshirtSize === item.size
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted hover:bg-primary hover:text-white"
                        }`}
                      >
                        {form.tshirtSize === item.size ? "Selected ✓" : "Choose"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-3 p-3 rounded-xl bg-muted/60 text-[11px] text-muted-foreground flex items-center gap-2">
            <Info className="w-4 h-4 text-primary shrink-0" />
            <span>Tip: For a more relaxed fit, consider picking one size up from your regular size.</span>
          </div>
        </DialogContent>
      </Dialog>

      {/* Quick Data Correction Request Modal */}
      <Dialog open={correctionModalOpen} onOpenChange={setCorrectionModalOpen}>
        <DialogContent className="rounded-3xl max-w-md p-6">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold font-display flex items-center gap-2">
              <Edit3 className="w-5 h-5 text-primary" />
              <span>Data Correction Request (Helpline)</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              If any detail in the official database is incorrect, describe it below to notify the admin directly. Your form will live-sync automatically once updated.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const fullMsg = `*JU 52nd Batch - Data Correction Request* 🎓\n• Class Roll: ${form.roll || "Not specified"}\n• Current Name: ${form.name || "Not specified"}\n• Department: ${form.department || "Not specified"}\n• Current Hall: ${form.hall || "Not specified"}\n• Issue Type: ${
                correctionForm.issueType === "hall"
                  ? "Incorrect residential hall"
                  : correctionForm.issueType === "department"
                  ? "Incorrect department"
                  : correctionForm.issueType === "name"
                  ? "Name spelling error"
                  : correctionForm.issueType === "missing_roll"
                  ? "Roll missing from list"
                  : "Other issue"
              }\n• Correction Needed: ${correctionForm.details}\n• Contact Phone: ${correctionForm.contactPhone || form.phone || "Not specified"}\n\nPlease update this record from the admin panel.`;

              const targetUrl = `https://wa.me/${waNum}?text=${encodeURIComponent(fullMsg)}`;
              window.open(targetUrl, "_blank");
              setCorrectionModalOpen(false);
              toast({
                title: "Opening WhatsApp... 💬",
                description: "Your registration form will sync live once the admin updates your info.",
              });
            }}
            className="space-y-3.5 mt-2"
          >
            <div>
              <label className="text-xs font-bold text-foreground block mb-1">
                Class Roll Number
              </label>
              <input
                readOnly
                value={form.roll || "Roll field is empty"}
                className="w-full rounded-xl border bg-muted/50 px-3.5 py-2.5 text-xs font-mono font-bold text-foreground"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-foreground block mb-1">
                Which field needs correction?
              </label>
              <select
                value={correctionForm.issueType}
                onChange={(e) =>
                  setCorrectionForm({ ...correctionForm, issueType: e.target.value })
                }
                className="w-full rounded-xl border bg-card px-3.5 py-2.5 text-xs font-medium"
              >
                <option value="hall">Incorrect residential hall</option>
                <option value="department">Incorrect department name</option>
                <option value="name">Name spelling error</option>
                <option value="missing_roll">My roll is missing from the list</option>
                <option value="other">Other issue</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-foreground block mb-1">
                Correct details *
              </label>
              <textarea
                required
                rows={3}
                placeholder="e.g., My correct hall is Bir Pratik Taramon Bibi Hall (currently showing Jahanara Imam Hall)"
                value={correctionForm.details}
                onChange={(e) =>
                  setCorrectionForm({ ...correctionForm, details: e.target.value })
                }
                className="w-full rounded-xl border bg-card p-3 text-xs placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-foreground block mb-1">
                Your Phone Number
              </label>
              <input
                placeholder="01XXXXXXXXX"
                value={correctionForm.contactPhone || form.phone}
                onChange={(e) =>
                  setCorrectionForm({
                    ...correctionForm,
                    contactPhone: e.target.value.replace(/[^0-9]/g, "").slice(0, 11),
                  })
                }
                className="w-full rounded-xl border bg-card px-3.5 py-2.5 text-xs font-mono"
              />
            </div>

            <div className="pt-2 flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setCorrectionModalOpen(false)}
                className="flex-1 rounded-xl text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="flex-1 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                Send via WhatsApp
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
