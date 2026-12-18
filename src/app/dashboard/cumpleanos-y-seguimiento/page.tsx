"use client";

import React, { useEffect, useRef, useState } from "react";
import { MaterialIcon } from "@/src/components/dashboard/MaterialIcon";
import { useDashboard } from "@/src/components/dashboard/DashboardProvider";
import { AdminStateService } from "@/src/services/adminStateService";

type CelebrationPreference =
  | "celebracion_empresa"
  | "saludo"
  | "sin_celebracion"
  | "dia_libre";

type BirthdayProfile = {
  fullName: string;
  email: string;
  birthDate: string;
  jobTitle: string;
  department: string;
  celebrationPreference: CelebrationPreference;
};

const CELEBRATION_PREFERENCES: {
  value: CelebrationPreference;
  label: string;
}[] = [
  { value: "celebracion_empresa", label: "Me gustaría que celebren mi cumpleaños en la empresa" },
  { value: "saludo", label: "Prefiero solo un saludo" },
  { value: "sin_celebracion", label: "Prefiero no hacer celebración" },
  { value: "dia_libre", label: "Tomar el día libre" },
];

type SurveyQuestion = {
  id: number;
  text: string;
  options?: string[];
  placeholder?: string;
};

const SURVEY_QUESTIONS: SurveyQuestion[] = [
  { id: 1, text: "¿Cómo te has sentido integrado al equipo?", options: ["Muy bien", "Bien", "Regular", "Mejorable"] },
  { id: 2, text: "¿Cómo ha sido tu integración al departamento?", options: ["Excelente", "Buena", "Regular", "Necesita mejorar"] },
  { id: 3, text: "¿Tienes claros los objetivos y responsabilidades de tu puesto?", options: ["Sí, totalmente", "Sí, parcialmente", "Tengo algunas dudas", "No"] },
  { id: 4, text: "¿Qué aspectos de tu onboarding te han resultado más útiles?", placeholder: "Escribe tu respuesta..." },
  { id: 5, text: "¿Sientes que cuentas con el apoyo necesario?", options: ["Sí", "A veces", "No"] },
  { id: 6, text: "¿Qué tipo de apoyo adicional te gustaría recibir?", placeholder: "Escribe tu respuesta..." },
  { id: 7, text: "¿Cómo valoras la comunicación con tu supervisor?", options: ["Excelente", "Buena", "Regular", "Deficiente"] },
  { id: 8, text: "¿Has tenido suficiente apoyo para resolver tus dudas?", options: ["Sí", "A veces", "No"] },
  { id: 9, text: "¿El tiempo asignado a tus actividades ha sido adecuado?", options: ["Sí", "Mayormente", "Insuficiente", "Excesivo"] },
  { id: 10, text: "¿Qué espacios o herramientas te han ayudado más?", placeholder: "Escribe tu respuesta..." },
  { id: 11, text: "¿Qué cambio mejoraría tu experiencia?", placeholder: "Escribe tu respuesta..." },
  { id: 12, text: "¿Qué aspecto del programa te gustaría que se mejorara?", placeholder: "Escribe tu respuesta..." },
  { id: 13, text: "¿Qué aprendizaje nuevo consideras más importante?", placeholder: "Escribe tu respuesta..." },
  { id: 14, text: "¿Qué habilidades te gustaría desarrollar durante el programa?", placeholder: "Escribe tu respuesta..." },
  { id: 15, text: "¿Cómo participas actualmente en los proyectos asignados?", options: ["Como responsable", "Como colaborador", "En observación", "Aún no participo"] },
  { id: 16, text: "¿Qué duda principal tienes en este momento?", placeholder: "Escribe tu respuesta..." },
  { id: 17, text: "¿Qué feedback te ha sido más útil hasta ahora?", placeholder: "Escribe tu respuesta..." },
  { id: 18, text: "¿Qué te motiva a continuar con el programa?", placeholder: "Escribe tu respuesta..." },
  { id: 19, text: "¿Qué recomendarías a otros pasantes o al equipo?", placeholder: "Escribe tu respuesta..." },
  { id: 20, text: "¿Hay algún comentario final que quieras compartir?", placeholder: "Escribe tu comentario..." },
];

export default function CumpleanosYSeguimientoPage() {
  const { profile } = useDashboard();
  const [activeTab, setActiveTab] = useState<"cumpleanos" | "seguimiento">("cumpleanos");
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [pasanteId, setPasanteId] = useState<string | null>(null);
  const [departments, setDepartments] = useState<string[]>([]);
  const [showBirthdayForm, setShowBirthdayForm] = useState<boolean>(false);
  const [birthdayProfile, setBirthdayProfile] = useState<BirthdayProfile>({
    fullName: `${profile.firstName} ${profile.lastName}`.trim(),
    email: profile.email,
    birthDate: "",
    jobTitle: profile.role || "",
    department: profile.department || "",
    celebrationPreference: "celebracion_empresa",
  });
  const [birthdaySaveMessage, setBirthdaySaveMessage] = useState<string | null>(null);
  const [birthdaySaveError, setBirthdaySaveError] = useState<string | null>(null);
  const birthdayProfileLoaded = useRef(false);
  const birthdayFormEditing = useRef(false);

  useEffect(() => {
    const sync = () => {
      setDepartments(AdminStateService.getDepartments());
      const currentPasante = AdminStateService.getCurrentPasante(profile.email);
      setPasanteId(currentPasante?.id || null);
      if (!birthdayFormEditing.current) {
        setShowBirthdayForm(
          !Boolean(currentPasante?.birthdayProfile?.celebrationPreference)
        );
      }
      if (!currentPasante || birthdayProfileLoaded.current) return;

      birthdayProfileLoaded.current = true;
      setBirthdayProfile({
        fullName: currentPasante.birthdayProfile?.fullName || currentPasante.name,
        email: currentPasante.birthdayProfile?.email || currentPasante.email,
        birthDate: currentPasante.birthdayProfile?.birthDate || "",
        jobTitle:
          currentPasante.birthdayProfile?.jobTitle || profile.role || "",
        department:
          currentPasante.birthdayProfile?.department ||
          (currentPasante.department !== "Sin asignar"
            ? currentPasante.department
            : profile.department || ""),
        celebrationPreference:
          currentPasante.birthdayProfile?.celebrationPreference ||
          "celebracion_empresa",
      });
    };

    const timer = window.setTimeout(sync, 0);
    const unsubscribe = AdminStateService.subscribeLiveState(sync, 2000);
    return () => {
      window.clearTimeout(timer);
      unsubscribe();
    };
  }, [profile]);

  const question = SURVEY_QUESTIONS[questionIndex];
  const currentAnswer = answers[question.id] || "";
  const progress = ((questionIndex + 1) / SURVEY_QUESTIONS.length) * 100;

  function answerQuestion(value: string) {
    setAnswers((previous) => ({ ...previous, [question.id]: value }));
    if (questionIndex < SURVEY_QUESTIONS.length - 1) {
      window.setTimeout(() => setQuestionIndex((index) => index + 1), 180);
    } else {
      window.setTimeout(() => setSubmitted(true), 180);
    }
  }

  function goBack() {
    setSubmitted(false);
    setQuestionIndex((index) => Math.max(0, index - 1));
  }

  function goNext() {
    if (!currentAnswer.trim()) return;
    if (questionIndex < SURVEY_QUESTIONS.length - 1) {
      setQuestionIndex((index) => index + 1);
    } else {
      setSubmitted(true);
    }
  }

  function handleBirthdayProfileChange<K extends keyof BirthdayProfile>(
    field: K,
    value: BirthdayProfile[K]
  ) {
    setBirthdaySaveMessage(null);
    setBirthdaySaveError(null);
    setBirthdayProfile((current) => ({ ...current, [field]: value }));
  }

  function handleBirthdayProfileSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBirthdaySaveMessage(null);
    setBirthdaySaveError(null);

    if (!birthdayProfile.department.trim()) {
      setBirthdaySaveError("Selecciona tu área o departamento.");
      return;
    }

    if (!pasanteId) {
      setBirthdaySaveError(
        "No encontramos tu registro de pasante. Contacta a tu supervisor para guardar el perfil."
      );
      return;
    }

    const updated = AdminStateService.updatePasante(pasanteId, {
      birthdayProfile,
    });
    if (!updated) {
      setBirthdaySaveError(
        "No se pudo guardar el perfil. Actualiza la página e inténtalo nuevamente."
      );
      return;
    }
    birthdayFormEditing.current = false;
    setShowBirthdayForm(false);
    setBirthdaySaveMessage("Tus preferencias de cumpleaños fueron guardadas.");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#F05A28]">
            CAPITAL HUMANO
          </span>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[#121316] sm:text-3xl">
            {activeTab === "cumpleanos" ? "Cumpleaños" : "Encuesta de seguimiento"}
          </h1>
          <p className="mt-1 text-xs text-[#6C707A] sm:text-sm">
            {activeTab === "cumpleanos"
              ? "Celebra y registra a los próximos compañeros que cumplen años."
              : "Cuéntanos cómo ha sido tu experiencia de integración en el programa."}
          </p>
        </div>

        <div className="inline-flex self-start rounded-2xl border border-[#EAE5DB] bg-white p-1.5 shadow-xs lg:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab("cumpleanos")}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
              activeTab === "cumpleanos"
                ? "bg-[#121316] text-white shadow-sm"
                : "text-neutral-600 hover:bg-[#FAF7F2] hover:text-[#121316]"
            }`}
          >
            Cumpleaños
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("seguimiento")}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
              activeTab === "seguimiento"
                ? "bg-[#F05A28] text-white shadow-sm"
                : "text-neutral-600 hover:bg-[#FAF7F2] hover:text-[#121316]"
            }`}
          >
            Seguimiento
          </button>
        </div>
      </div>

      {activeTab === "cumpleanos" ? (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.5fr)]">
          <aside className="space-y-4 rounded-3xl border border-[#EAE5DB] bg-white p-5 shadow-sm">
            <h1 className="mt-1 text-lg font-extrabold text-[#121316]">¿Cómo celebramos los cumpleaños?</h1>
            <p className="mt-1 text-xs text-[#6C707A]">Tu información se mantendrá confidencial y se usará exclusivamente para coordinar detalles de bienestar con tu equipo.</p>
            {[
              ["Celebracion en equipo", "Un espacio especial junto a tu departamento."],
              ["Saludo corporativo", "Reconocimiento interno en canales oficiales."],
              ["Día libre de cumpleaños", "Disfruta tu fecha especial con tiempo libre."],
              ["Sin celebración", "Respetamos tu privacidad"],
            ].map(([title, text]) => (
              <div key={title} className="rounded-2xl border border-[#EEE9DF] bg-[#FDFCF9] p-4">
                <div className="flex items-start gap-3">
                  <div>
                    <h3 className="text-xs font-extrabold text-[#121316]">{title}</h3>
                    <p className="mt-1 text-[11px] leading-5 text-[#77756F]">{text}</p>
                  </div>
                </div>
              </div>
            ))}
          </aside>

          <section className="rounded-3xl border border-[#EAE5DB] bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-col gap-3 border-b border-[#F1EDE5] pb-5 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h2 className="mt-1 text-lg font-extrabold text-[#121316]">Completa tu perfil de cumpleaños</h2>
                <p className="mt-1 text-xs text-[#6C707A]">
                  Comparte tus datos y preferencias para que podamos celebrar de la forma que prefieras.
                </p>
              </div>
            </div>
            {showBirthdayForm ? (
            <form onSubmit={handleBirthdayProfileSubmit} className="mt-5 space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1.5">
                  <span className="text-[11px] font-bold text-[#45464B]">
                    Nombre completo <span className="text-[#F05A28]">*</span>
                  </span>
                  <input
                    required
                    value={birthdayProfile.fullName}
                    readOnly
                    autoComplete="name"
                    className="w-full cursor-not-allowed rounded-xl border border-[#EAE5DB] bg-transparent px-3.5 py-2.5 text-xs text-[#121316]/45 outline-none"
                    placeholder="Tu nombre y apellido"
                  />
                </label>
                <label className="space-y-1.5">
                  <span className="text-[11px] font-bold text-[#45464B]">
                    Correo corporativo / personal <span className="text-[#F05A28]">*</span>
                  </span>
                  <input
                    required
                    type="email"
                    value={birthdayProfile.email}
                    readOnly
                    autoComplete="email"
                    className="w-full cursor-not-allowed rounded-xl border border-[#EAE5DB] bg-transparent px-3.5 py-2.5 text-xs text-[#121316]/45 outline-none"
                    placeholder="nombre@empresa.com"
                  />
                </label>
                <label className="space-y-1.5">
                  <span className="text-[11px] font-bold text-[#45464B]">
                    Fecha de nacimiento <span className="text-[#F05A28]">*</span>
                  </span>
                  <input
                    required
                    type="date"
                    value={birthdayProfile.birthDate}
                    onChange={(event) =>
                      handleBirthdayProfileChange("birthDate", event.target.value)
                    }
                    className="w-full rounded-xl border border-[#EAE5DB] bg-[#FAF8F5] px-3.5 py-2.5 text-xs text-[#121316] outline-none focus:border-[#F05A28] focus:ring-2 focus:ring-[#F05A28]/15"
                  />
                </label>
                <label className="space-y-1.5">
                  <span className="text-[11px] font-bold text-[#45464B]">
                    Rol o cargo actual
                  </span>
                  <input
                    value={birthdayProfile.jobTitle}
                    readOnly
                    className="w-full cursor-not-allowed rounded-xl border border-[#EAE5DB] bg-transparent px-3.5 py-2.5 text-xs text-[#121316]/45 outline-none"
                    placeholder="Ej. Project Manager"
                  />
                </label>
              </div>

              <fieldset>
                <legend className="mb-2 text-[11px] font-bold text-[#45464B]">
                  Área / departamento <span className="text-[#F05A28]">*</span>
                </legend>
                <div className="flex flex-wrap gap-2">
                  {departments.map((department) => (
                    <button
                      key={department}
                      type="button"
                      disabled
                      aria-pressed={birthdayProfile.department === department}
                      className={`cursor-not-allowed rounded-full border px-3 py-1.5 text-[11px] font-bold ${
                        birthdayProfile.department === department
                          ? "border-[#121316]/35 bg-[#121316]/35 text-white/75"
                          : "border-[#EAE5DB] bg-transparent text-[#62656D]/35"
                      }`}
                    >
                      {department}
                    </button>
                  ))}
                </div>
                {!departments.includes(birthdayProfile.department) &&
                  birthdayProfile.department && (
                    <p className="mt-2 text-[10px] text-[#77756F]">
                      Área actual: {birthdayProfile.department}
                    </p>
                  )}
              </fieldset>

              <fieldset>
                <legend className="mb-2 text-[11px] font-bold text-[#45464B]">
                  Preferencia de celebración <span className="text-[#F05A28]">*</span>
                </legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {CELEBRATION_PREFERENCES.map((preference) => (
                    <label
                      key={preference.value}
                      className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 text-[11px] font-semibold leading-4 transition-colors ${
                        birthdayProfile.celebrationPreference === preference.value
                          ? "border-[#F05A28] bg-[#FFF6F1] text-[#3D302A]"
                          : "border-[#EAE5DB] text-[#62656D] hover:border-[#F05A28]/50"
                      }`}
                    >
                      <input
                        required
                        type="radio"
                        name="celebrationPreference"
                        value={preference.value}
                        checked={
                          birthdayProfile.celebrationPreference === preference.value
                        }
                        onChange={(event) =>
                          handleBirthdayProfileChange(
                            "celebrationPreference",
                            event.target.value as CelebrationPreference
                          )
                        }
                        className="mt-0.5 accent-[#F05A28]"
                      />
                      {preference.label}
                    </label>
                  ))}
                </div>
              </fieldset>

              {birthdaySaveError && (
                <p role="alert" className="text-xs font-semibold text-red-600">
                  {birthdaySaveError}
                </p>
              )}
              {birthdaySaveMessage && (
                <p role="status" className="text-xs font-semibold text-emerald-700">
                  {birthdaySaveMessage}
                </p>
              )}

              <div className="flex justify-end border-t border-[#F1EDE5] pt-4">
                <button
                  type="submit"
                  className="rounded-xl bg-[#F05A28] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#D94B1C]"
                >
                  Guardar preferencias de cumpleaños
                </button>
              </div>
            </form>
            ) : (              
              <div className="flex min-h-[250px] flex-col items-center justify-center gap-2 pt-10">
                <img src="/ok.png" height={200} width={200} alt="Cumpleaños completado"></img>
                <span className="mt-1 text-xl font-extrabold tracking-tight text-[#121316] sm:text-2xl">Tus preferencias fueron guardadas</span>
                <button
                  type="button"
                  onClick={() => {
                    birthdayFormEditing.current = true;
                    setShowBirthdayForm(true);
                  }}
                  className="mt-1 cursor-pointer text-xs font-normal text-[#F05A28] underline underline-offset-4 hover:font-bold sm:text-sm"
                >
                  ¿Desea modificar sus preferencias?
                </button>
              </div>
            )}
          </section>
        </div>
      ) : (
        <section className="mx-auto max-w-4xl rounded-3xl border border-[#EAE5DB] bg-white shadow-sm">
          {submitted ? (
            <div className="p-8 text-center sm:p-12">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <MaterialIcon name="check_circle" size={34} filled />
              </div>
              <h2 className="mt-5 text-xl font-extrabold text-[#121316]">Encuesta completada</h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#77756F]">
                Gracias por compartir tu experiencia. Tus respuestas han sido registradas en esta sesión.
              </p>
              <button
                type="button"
                onClick={() => {
                  setAnswers({});
                  setQuestionIndex(0);
                  setSubmitted(false);
                }}
                className="mt-6 rounded-xl border border-[#EAE5DB] px-4 py-2.5 text-xs font-bold text-[#121316] hover:border-[#F05A28] hover:text-[#F05A28]"
              >
                Reiniciar encuesta
              </button>
            </div>
          ) : (
            <>
              <div className="border-b border-[#F1EDE5] px-5 py-4 sm:px-7">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#F05A28]">
                      Evaluación de integración
                    </p>
                    <p className="mt-1 text-xs font-bold text-[#77756F]">
                      Pregunta {questionIndex + 1} de {SURVEY_QUESTIONS.length}
                    </p>
                  </div>
                  <span className="rounded-full bg-[#FFF1EA] px-3 py-1 text-[11px] font-extrabold text-[#F05A28]">
                    {Math.round(progress)}%
                  </span>
                </div>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#EFEAE1]">
                  <div className="h-full rounded-full bg-[#F05A28] transition-all duration-300" style={{ width: `${progress}%` }} />
                </div>
              </div>

              <div className="p-5 sm:p-7">
                <h2 className="text-lg font-extrabold leading-7 text-[#121316] sm:text-xl">
                  {question.text}
                </h2>

                {question.options ? (
                  <div className="mt-5 grid gap-2 sm:grid-cols-2">
                    {question.options.map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => answerQuestion(option)}
                        className={`rounded-2xl border px-4 py-3 text-left text-sm font-bold transition-all cursor-pointer ${
                          currentAnswer === option
                            ? "border-[#F05A28] bg-[#FFF4EF] text-[#C84318]"
                            : "border-[#EAE5DB] bg-white text-[#62656D] hover:border-[#F05A28]/50 hover:bg-[#FFFDFC]"
                        }`}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                ) : (
                  <textarea
                    value={currentAnswer}
                    onChange={(event) =>
                      setAnswers((previous) => ({
                        ...previous,
                        [question.id]: event.target.value,
                      }))
                    }
                    placeholder={question.placeholder}
                    rows={5}
                    className="mt-5 w-full resize-none rounded-2xl border border-[#EAE5DB] px-4 py-3 text-sm text-[#121316] outline-none transition-all placeholder:text-[#AAA9A4] focus:border-[#F05A28] focus:ring-2 focus:ring-[#F05A28]/15"
                  />
                )}

                <div className="mt-6 flex items-center justify-between gap-3 border-t border-[#F1EDE5] pt-5">
                  <button
                    type="button"
                    onClick={goBack}
                    disabled={questionIndex === 0}
                    className="inline-flex items-center gap-2 rounded-xl border border-[#EAE5DB] px-4 py-2.5 text-xs font-bold text-[#62656D] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <MaterialIcon name="arrow_back" size={16} />
                    Anterior
                  </button>
                  {!question.options && (
                    <button
                      type="button"
                      onClick={goNext}
                      disabled={!currentAnswer.trim()}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#F05A28] px-4 py-2.5 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {questionIndex === SURVEY_QUESTIONS.length - 1 ? "Enviar" : "Siguiente"}
                      <MaterialIcon name="arrow_forward" size={16} />
                    </button>
                  )}
                </div>
              </div>
            </>
          )}
        </section>
      )}
    </div>
  );
}
