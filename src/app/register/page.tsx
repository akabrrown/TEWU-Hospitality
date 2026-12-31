"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  Eye,
  EyeOff,
  Loader2,
  ShieldAlert,
} from "lucide-react";
import { registerStudentSchema } from "@/lib/domain/schemas";
import { FieldError, fieldInputClass } from "@/components/ui/field-error";

const INSTITUTIONS = [
  { id: "inst-ug", name: "University of Ghana, Legon", short: "UG Legon" },
  { id: "inst-upsa", name: "UPSA, Accra", short: "UPSA" },
  { id: "inst-gimpa", name: "GIMPA", short: "GIMPA" },
  { id: "inst-gctu", name: "GCTU", short: "GCTU" },
  { id: "inst-knust-acc", name: "KNUST Accra City", short: "KNUST" },
  { id: "inst-other", name: "Other university or college", short: "Other" },
] as const;

const STEPS = [
  { num: 1, title: "Account" },
  { num: 2, title: "University" },
  { num: 3, title: "Safety" },
];

type RegisterFormState = {
  fullName: string;
  gender: "" | "male" | "female";
  email: string;
  phone: string;
  password: string;
  institutionId: string;
  institutionOther: string;
  programme: string;
  level: string;
  studentNumber: string;
  dateOfBirth: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  guardianName: string;
  guardianPhone: string;
  acceptTerms: boolean;
  acceptPrivacy: boolean;
};

type FieldErrorMap = Partial<Record<keyof RegisterFormState, string>>;

export default function RegisterPage() {
  const [step, setStep] = useState(1);
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState<RegisterFormState>({
    fullName: "",
    gender: "",
    email: "",
    phone: "",
    password: "",
    institutionId: "inst-upsa",
    institutionOther: "",
    programme: "",
    level: "Level 100",
    studentNumber: "",
    dateOfBirth: "2005-06-15",
    emergencyContactName: "",
    emergencyContactPhone: "",
    guardianName: "",
    guardianPhone: "",
    acceptTerms: false,
    acceptPrivacy: false,
  });
  const [fieldErrors, setFieldErrors] = useState<FieldErrorMap>({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isMinor = useMemo(() => {
    if (!form.dateOfBirth) return false;
    const dob = new Date(form.dateOfBirth);
    const today = new Date();
    let age = today.getFullYear() - dob.getFullYear();
    const m = today.getMonth() - dob.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) age -= 1;
    return age < 18;
  }, [form.dateOfBirth]);

  function validateFields(keys: (keyof RegisterFormState)[], nextState = form): boolean {
    const parsed = registerStudentSchema.safeParse(nextState);
    const zodErrs = parsed.success ? {} : parsed.error.flatten().fieldErrors;
    const updates: FieldErrorMap = {};
    let valid = true;

    for (const key of keys) {
      let msg = zodErrs[key]?.[0];
      if (!msg && isMinor && key === "guardianName" && nextState.guardianName.trim().length < 2) {
        msg = "Enter parent or guardian full name";
      }
      if (!msg && isMinor && key === "guardianPhone" && nextState.guardianPhone.trim().length < 10) {
        msg = "Enter a valid guardian phone number";
      }
      updates[key] = msg;
      if (msg) valid = false;
    }

    setFieldErrors((prev) => ({ ...prev, ...updates }));
    return valid;
  }

  function updateField<K extends keyof RegisterFormState>(key: K, value: RegisterFormState[K]) {
    const next = { ...form, [key]: value };
    setForm(next);
    if (fieldErrors[key]) {
      validateFields([key], next);
    }
  }

  function nextStep() {
    setError(null);
    if (step === 1) {
      if (validateFields(["fullName", "gender", "email", "phone", "password"])) setStep(2);
    } else if (step === 2) {
      const keys: (keyof RegisterFormState)[] = [
        "institutionId",
        ...(form.institutionId === "inst-other" ? (["institutionOther"] as const) : []),
        "programme",
        "studentNumber",
        "level",
      ];
      if (validateFields(keys)) setStep(3);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const step3Keys: (keyof RegisterFormState)[] = [
      "dateOfBirth",
      "emergencyContactName",
      "emergencyContactPhone",
      "acceptTerms",
      "acceptPrivacy",
      ...(isMinor ? (["guardianName", "guardianPhone"] as const) : []),
    ];
    if (!validateFields(step3Keys)) return;

    setSubmitting(true);
    try {
      const res = await fetch("/api/v1/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) {
        if (json.errors) {
          const mapped: FieldErrorMap = {};
          for (const [k, v] of Object.entries(json.errors as Record<string, string[]>)) {
            if (v[0]) mapped[k as keyof RegisterFormState] = v[0];
          }
          setFieldErrors((prev) => ({ ...prev, ...mapped }));
        }
        setError(json.detail ?? "Check the highlighted fields and try again.");
        return;
      }
      window.location.assign(json.data.redirectTo);
    } catch {
      setError("Connection lost while creating your account.");
    } finally {
      setSubmitting(false);
    }
  }

  const pwdHasLen = form.password.length >= 8;

  return (
    <div className="min-h-dvh flex flex-col lg:grid lg:grid-cols-12 bg-[#FAF6EF] text-[#1B2321]">
      {/* Mobile & Tablet Residence Photo Banner (< lg) */}
      <div className="relative lg:hidden h-[195px] sm:h-[230px] shrink-0 overflow-hidden bg-[#0E4A46] text-white">
        <Image
          src="/images/rooms/room-2in1-standard.jpg"
          alt="Twin student room at Tewu Hospitality"
          fill
          priority
          sizes="100vw"
          className="object-cover opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0A2E2B]/65 via-[#0E4A46]/45 to-[#0E4A46]/95" />

        <div className="relative z-10 flex h-full flex-col justify-between px-4 pt-[max(0.85rem,env(safe-area-inset-top))] pb-11 sm:px-6">
          <div className="flex items-center justify-between gap-2">
            <Link
              href="/"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-white/30 bg-white/15 px-3.5 text-xs font-semibold text-white backdrop-blur-md hover:bg-white/25"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Home</span>
            </Link>
            <Link
              href="/login"
              className="inline-flex min-h-[36px] items-center rounded-full border border-white/30 bg-white/15 px-3.5 text-xs font-semibold text-white backdrop-blur-md hover:bg-white/25"
            >
              Sign in
            </Link>
          </div>

          <div className="space-y-0.5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#EBD2A4]">
              TEWU HOSPITALITY | 2027/2028 | SEM 2
            </p>
            <h2 className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
              Reserve your bed.
            </h2>
          </div>
        </div>
      </div>

      {/* Left Visual Column (Desktop lg+) */}
      <div className="relative hidden lg:flex lg:col-span-5 flex-col justify-between overflow-hidden bg-[#0E4A46] p-10 text-white">
        <Image
          src="/images/rooms/room-2in1-standard.jpg"
          alt="Twin student room at Tewu Hospitality"
          fill
          priority
          sizes="42vw"
          className="object-cover opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0E4A46]/95 via-[#0E4A46]/40 to-[#0E4A46]/30" />

        <div className="relative z-10">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-white text-[#0E4A46]">
              <Building2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="font-heading text-lg font-bold tracking-tight">
              Tewu Hospitality
            </span>
          </Link>
        </div>

        <div className="relative z-10 space-y-4">
          <h2 className="font-heading text-3xl font-bold leading-[1.15]">
            Reserve your bed for 2027/2028 - Sem 2.
          </h2>
          <ul className="space-y-2 text-sm text-white/90">
            <li className="flex items-center gap-2">
              <Check className="h-4 w-4 text-[#8CD9A8]" aria-hidden="true" />
              <span>79 rooms | 5 room types</span>
            </li>
            <li className="flex items-center gap-2">
              <Check className="h-4 w-4 text-[#8CD9A8]" aria-hidden="true" />
              <span>48-hour hold on your bed</span>
            </li>
            <li className="flex items-center gap-2">
              <Check className="h-4 w-4 text-[#8CD9A8]" aria-hidden="true" />
              <span>Pay via bank transfer or branch deposit</span>
            </li>
          </ul>
        </div>
      </div>

      {/* Right Onboarding Column */}
      <div className="relative z-10 -mt-7 lg:mt-0 flex-1 lg:col-span-7 flex flex-col justify-between rounded-t-[28px] lg:rounded-none bg-white lg:bg-[#FAF6EF] px-5 pt-6 pb-6 sm:px-10 lg:px-16 shadow-[0_-12px_36px_rgba(14,74,70,0.14)] lg:shadow-none">
        {/* Desktop Top Navigation Row */}
        <div className="hidden lg:flex items-center justify-between gap-2">
          <Link
            href="/"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#DFD6C5] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1B2321] hover:border-[#0E4A46] hover:text-[#0E4A46] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to home</span>
          </Link>
          <Link
            href="/login"
            className="text-sm font-semibold text-[#0E4A46] hover:text-[#B34E28] transition-colors"
          >
            Sign in
          </Link>
        </div>

        <main className="mx-auto w-full max-w-[480px] py-2 lg:py-8 space-y-5 sm:space-y-6">
          <div className="space-y-4">
            <ol className="flex items-center gap-2">
              {STEPS.map((s) => {
                const active = step === s.num;
                const done = step > s.num;
                return (
                  <li key={s.num} className="flex-1">
                    <div
                      className={`h-1.5 rounded-full transition-colors ${
                        done || active ? "bg-[#0E4A46]" : "bg-[#DFD6C5]"
                      }`}
                    />
                    <span
                      className={`mt-1.5 block text-xs font-medium ${
                        active ? "text-[#0E4A46] font-semibold" : "text-[#4B5955]"
                      }`}
                    >
                      {s.num}. {s.title}
                    </span>
                  </li>
                );
              })}
            </ol>

            <h1 className="font-heading text-2xl sm:text-3xl font-bold text-[#0E4A46]">
              {step === 1
                ? "Create your account"
                : step === 2
                  ? "Your UPSA student details"
                  : "Emergency contact & terms"}
            </h1>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-[10px] border border-[#E8BDBD] bg-[#FBEAEA] px-4 py-3 text-sm text-[#8B2323]"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {step === 1 && (
              <>
                <div>
                  <label htmlFor="fullName" className="block text-sm font-medium mb-1.5">
                    Full legal name
                  </label>
                  <input
                    id="fullName"
                    aria-invalid={Boolean(fieldErrors.fullName)}
                    aria-describedby={fieldErrors.fullName ? "fullName-err" : undefined}
                    value={form.fullName}
                    onChange={(e) => updateField("fullName", e.target.value)}
                    onBlur={() => validateFields(["fullName"])}
                    placeholder="Full name"
                    className={fieldInputClass(Boolean(fieldErrors.fullName))}
                  />
                  <FieldError id="fullName-err" message={fieldErrors.fullName} />
                </div>

                <div>
                  <span className="block text-sm font-medium mb-1.5">
                    Gender <span className="text-xs font-normal text-[#4B5955]">(for same-gender room placement)</span>
                  </span>
                  <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Gender">
                    {(
                      [
                        { value: "female", label: "Female" },
                        { value: "male", label: "Male" },
                      ] as const
                    ).map((opt) => {
                      const active = form.gender === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => updateField("gender", opt.value)}
                          onBlur={() => validateFields(["gender"])}
                          className={`min-h-[44px] rounded-[10px] border px-4 text-sm font-semibold transition-colors ${
                            active
                              ? "border-[#0E4A46] bg-[#0E4A46] text-white"
                              : fieldErrors.gender
                                ? "border-[#A32D2D] bg-[#FBEAEA]/40 text-[#1B2321]"
                                : "border-[#DFD6C5] bg-white text-[#1B2321] hover:border-[#0E4A46]"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                  <FieldError id="gender-err" message={fieldErrors.gender} />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="email" className="block text-sm font-medium mb-1.5">
                      Email address
                    </label>
                    <input
                      id="email"
                      type="email"
                      aria-invalid={Boolean(fieldErrors.email)}
                      aria-describedby={fieldErrors.email ? "email-err" : undefined}
                      value={form.email}
                      onChange={(e) => updateField("email", e.target.value)}
                      onBlur={() => validateFields(["email"])}
                      placeholder="name@example.com"
                      className={fieldInputClass(Boolean(fieldErrors.email))}
                    />
                    <FieldError id="email-err" message={fieldErrors.email} />
                  </div>
                  <div>
                    <label htmlFor="phone" className="block text-sm font-medium mb-1.5">
                      Ghana mobile
                    </label>
                    <input
                      id="phone"
                      type="tel"
                      inputMode="tel"
                      aria-invalid={Boolean(fieldErrors.phone)}
                      aria-describedby={fieldErrors.phone ? "phone-err" : undefined}
                      value={form.phone}
                      onChange={(e) => updateField("phone", e.target.value)}
                      onBlur={() => validateFields(["phone"])}
                      placeholder="0XXXXXXXXXX"
                      className={fieldInputClass(Boolean(fieldErrors.phone))}
                    />
                    <FieldError id="phone-err" message={fieldErrors.phone} />
                  </div>
                </div>

                <div>
                  <label htmlFor="password" className="block text-sm font-medium mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      aria-invalid={Boolean(fieldErrors.password)}
                      aria-describedby={fieldErrors.password ? "password-err" : "password-hint"}
                      value={form.password}
                      onChange={(e) => updateField("password", e.target.value)}
                      onBlur={() => validateFields(["password"])}
                      placeholder="Enter password"
                      className={fieldInputClass(Boolean(fieldErrors.password), "pr-12")}
                    />
                    <button
                      type="button"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-[8px] text-[#4B5955] hover:bg-[#F2ECE0]"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  <p
                    id="password-hint"
                    className={`mt-1.5 text-xs ${pwdHasLen ? "text-[#2F7D4F]" : "text-[#4B5955]"}`}
                  >
                    {pwdHasLen ? "At least 8 characters" : "Minimum 8 characters"}
                  </p>
                  <FieldError id="password-err" message={fieldErrors.password} />
                </div>

                <button
                  type="button"
                  onClick={nextStep}
                  className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-[10px] bg-[#0E4A46] px-5 py-3 text-sm font-semibold text-white hover:bg-[#0A3835]"
                >
                  <span>Continue</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </>
            )}

            {step === 2 && (
              <>
                <div className="space-y-2.5">
                  <span className="block text-sm font-medium">University / institution</span>
                  <div
                    role="radiogroup"
                    aria-label="Select your university"
                    aria-invalid={Boolean(fieldErrors.institutionId)}
                    className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
                  >
                    {INSTITUTIONS.map((inst) => {
                      const active = form.institutionId === inst.id;
                      return (
                        <button
                          key={inst.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => {
                            const next: RegisterFormState = {
                              ...form,
                              institutionId: inst.id,
                              institutionOther: inst.id === "inst-other" ? form.institutionOther : "",
                            };
                            setForm(next);
                            setFieldErrors((prev) => ({
                              ...prev,
                              institutionId: undefined,
                              institutionOther: inst.id === "inst-other" ? prev.institutionOther : undefined,
                            }));
                          }}
                          className={`flex min-h-[54px] items-center justify-between gap-2.5 rounded-[10px] border px-3.5 py-2.5 text-left transition-colors ${
                            active
                              ? "border-[#0E4A46] bg-[#F3F8F7] text-[#0E4A46]"
                              : "border-[#DFD6C5] bg-white text-[#1B2321] hover:border-[#0E4A46]/60"
                          }`}
                        >
                          <span className="min-w-0">
                            <span className="block text-sm font-semibold truncate">{inst.short}</span>
                            <span className="block text-xs text-[#4B5955] truncate">{inst.name}</span>
                          </span>
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                              active
                                ? "border-[#0E4A46] bg-[#0E4A46] text-white"
                                : "border-[#CBBFA8] bg-white"
                            }`}
                            aria-hidden="true"
                          >
                            {active && <Check className="h-3 w-3" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <FieldError id="institutionId-err" message={fieldErrors.institutionId} />

                  {form.institutionId === "inst-other" && (
                    <div className="pt-1">
                      <label htmlFor="institutionOther" className="block text-sm font-medium mb-1.5">
                        University / institution name
                      </label>
                      <input
                        id="institutionOther"
                        aria-invalid={Boolean(fieldErrors.institutionOther)}
                        aria-describedby={fieldErrors.institutionOther ? "institutionOther-err" : undefined}
                        value={form.institutionOther}
                        onChange={(e) => updateField("institutionOther", e.target.value)}
                        onBlur={() => validateFields(["institutionOther"])}
                        placeholder="Enter your university name (e.g. Central University)"
                        className={fieldInputClass(Boolean(fieldErrors.institutionOther))}
                      />
                      <FieldError id="institutionOther-err" message={fieldErrors.institutionOther} />
                    </div>
                  )}
                </div>

                <div>
                  <label htmlFor="programme" className="block text-sm font-medium mb-1.5">
                    Programme of study
                  </label>
                  <input
                    id="programme"
                    aria-invalid={Boolean(fieldErrors.programme)}
                    aria-describedby={fieldErrors.programme ? "programme-err" : undefined}
                    value={form.programme}
                    onChange={(e) => updateField("programme", e.target.value)}
                    onBlur={() => validateFields(["programme"])}
                    placeholder="Programme of study"
                    className={fieldInputClass(Boolean(fieldErrors.programme))}
                  />
                  <FieldError id="programme-err" message={fieldErrors.programme} />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="studentNumber" className="block text-sm font-medium mb-1.5">
                      Student ID number
                    </label>
                    <input
                      id="studentNumber"
                      aria-invalid={Boolean(fieldErrors.studentNumber)}
                      aria-describedby={fieldErrors.studentNumber ? "studentNumber-err" : undefined}
                      value={form.studentNumber}
                      onChange={(e) => updateField("studentNumber", e.target.value)}
                      onBlur={() => validateFields(["studentNumber"])}
                      placeholder="Student ID number"
                      className={fieldInputClass(Boolean(fieldErrors.studentNumber))}
                    />
                    <FieldError id="studentNumber-err" message={fieldErrors.studentNumber} />
                  </div>
                  <div>
                    <label htmlFor="level" className="block text-sm font-medium mb-1.5">
                      Level
                    </label>
                    <select
                      id="level"
                      value={form.level}
                      onChange={(e) => updateField("level", e.target.value)}
                      className={fieldInputClass(false)}
                    >
                      {["Level 100", "Level 200", "Level 300", "Level 400", "Postgraduate"].map((lvl) => (
                        <option key={lvl} value={lvl}>{lvl}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="min-h-[48px] inline-flex items-center justify-center gap-1.5 rounded-full border border-[#DFD6C5] bg-white px-4 text-sm font-medium text-[#1B2321] hover:border-[#0E4A46]"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    <span>Back</span>
                  </button>
                  <button
                    type="button"
                    onClick={nextStep}
                    className="flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full bg-[#0E4A46] px-5 text-sm font-semibold text-white hover:bg-[#0A3835]"
                  >
                    <span>Continue</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </>
            )}

            {step === 3 && (
              <>
                <div>
                  <label htmlFor="dob" className="block text-sm font-medium mb-1.5">
                    Date of birth
                  </label>
                  <input
                    id="dob"
                    type="date"
                    aria-invalid={Boolean(fieldErrors.dateOfBirth)}
                    aria-describedby={fieldErrors.dateOfBirth ? "dob-err" : undefined}
                    value={form.dateOfBirth}
                    onChange={(e) => updateField("dateOfBirth", e.target.value)}
                    onBlur={() => validateFields(["dateOfBirth"])}
                    className={fieldInputClass(Boolean(fieldErrors.dateOfBirth))}
                  />
                  <FieldError id="dob-err" message={fieldErrors.dateOfBirth} />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="emergencyName" className="block text-sm font-medium mb-1.5">
                      Emergency contact
                    </label>
                    <input
                      id="emergencyName"
                      aria-invalid={Boolean(fieldErrors.emergencyContactName)}
                      aria-describedby={fieldErrors.emergencyContactName ? "emName-err" : undefined}
                      value={form.emergencyContactName}
                      onChange={(e) => updateField("emergencyContactName", e.target.value)}
                      onBlur={() => validateFields(["emergencyContactName"])}
                      placeholder="Full name"
                      className={fieldInputClass(Boolean(fieldErrors.emergencyContactName))}
                    />
                    <FieldError id="emName-err" message={fieldErrors.emergencyContactName} />
                  </div>
                  <div>
                    <label htmlFor="emergencyPhone" className="block text-sm font-medium mb-1.5">
                      Emergency phone
                    </label>
                    <input
                      id="emergencyPhone"
                      type="tel"
                      inputMode="tel"
                      aria-invalid={Boolean(fieldErrors.emergencyContactPhone)}
                      aria-describedby={fieldErrors.emergencyContactPhone ? "emPhone-err" : undefined}
                      value={form.emergencyContactPhone}
                      onChange={(e) => updateField("emergencyContactPhone", e.target.value)}
                      onBlur={() => validateFields(["emergencyContactPhone"])}
                      placeholder="0XXXXXXXXXX"
                      className={fieldInputClass(Boolean(fieldErrors.emergencyContactPhone))}
                    />
                    <FieldError id="emPhone-err" message={fieldErrors.emergencyContactPhone} />
                  </div>
                </div>

                {isMinor && (
                  <div className="rounded-[10px] border border-[#EBD2A4] bg-[#FBF1DF] p-4 space-y-3">
                    <p className="flex items-center gap-2 text-xs font-semibold text-[#7A4B07]">
                      <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                      <span>Guardian details required (under 18)</span>
                    </p>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <input
                          aria-label="Guardian full name"
                          aria-invalid={Boolean(fieldErrors.guardianName)}
                          placeholder="Full name"
                          value={form.guardianName}
                          onChange={(e) => updateField("guardianName", e.target.value)}
                          onBlur={() => validateFields(["guardianName"])}
                          className={fieldInputClass(Boolean(fieldErrors.guardianName), "min-h-[44px]")}
                        />
                        <FieldError id="gName-err" message={fieldErrors.guardianName} />
                      </div>
                      <div>
                        <input
                          aria-label="Guardian phone"
                          aria-invalid={Boolean(fieldErrors.guardianPhone)}
                          placeholder="0XXXXXXXXXX"
                          value={form.guardianPhone}
                          onChange={(e) => updateField("guardianPhone", e.target.value)}
                          onBlur={() => validateFields(["guardianPhone"])}
                          className={fieldInputClass(Boolean(fieldErrors.guardianPhone), "min-h-[44px]")}
                        />
                        <FieldError id="gPhone-err" message={fieldErrors.guardianPhone} />
                      </div>
                    </div>
                  </div>
                )}

                <div className="space-y-2.5 pt-1 text-xs text-[#4B5955]">
                  <div>
                    <label className="flex items-start gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.acceptTerms}
                        onChange={(e) => updateField("acceptTerms", e.target.checked)}
                        className="mt-0.5 h-4 w-4 accent-[#0E4A46]"
                      />
                      <span>
                        I accept the{" "}
                        <Link href="/terms" className="font-semibold text-[#0E4A46] underline">
                          Accommodation Terms
                        </Link>
                        .
                      </span>
                    </label>
                    <FieldError id="terms-err" message={fieldErrors.acceptTerms} />
                  </div>

                  <div>
                    <label className="flex items-start gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.acceptPrivacy}
                        onChange={(e) => updateField("acceptPrivacy", e.target.checked)}
                        className="mt-0.5 h-4 w-4 accent-[#0E4A46]"
                      />
                      <span>
                        I accept the{" "}
                        <Link href="/privacy" className="font-semibold text-[#0E4A46] underline">
                          Privacy Notice
                        </Link>
                        .
                      </span>
                    </label>
                    <FieldError id="privacy-err" message={fieldErrors.acceptPrivacy} />
                  </div>
                </div>

                <div className="flex gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="min-h-[48px] inline-flex items-center justify-center gap-1.5 rounded-full border border-[#DFD6C5] bg-white px-4 text-sm font-medium text-[#1B2321] hover:border-[#0E4A46]"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    <span>Back</span>
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full bg-[#B34E28] px-5 text-sm font-semibold text-white hover:bg-[#963F1E] disabled:opacity-50"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        <span>Creating account...</span>
                      </>
                    ) : (
                      <span>Create Account</span>
                    )}
                  </button>
                </div>
              </>
            )}
          </form>
        </main>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[#DFD6C5] pt-4 text-xs text-[#4B5955]">
          <div className="flex gap-4">
            <Link href="/terms" className="hover:text-[#0E4A46]">Terms</Link>
            <Link href="/privacy" className="hover:text-[#0E4A46]">Privacy</Link>
          </div>
          <span>Powered by Codey Dev</span>
        </footer>
      </div>
    </div>
  );
}
