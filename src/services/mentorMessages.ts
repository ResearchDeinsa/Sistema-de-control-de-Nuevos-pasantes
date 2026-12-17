export interface MentorMessage {
  author: string; 
  role: string;
  text: string;
}

const AUTOR = "Equipo de Research & Development";
const ROL = "Deinsa Global";

export const MENTOR_MESSAGES: Record<string, MentorMessage> = {
  github: {
    author: AUTOR,
    role: ROL,
    text: "¡Lo lograste! Ya sabes trabajar con ramas, commits claros y Pull Requests. Este flujo es la base de todo lo que construirás con el equipo: cada cambio que hagas pasará por aquí.",
  },
  "react-nextjs": {
    author: AUTOR,
    role: ROL,
    text: "Ya construyes interfaces con componentes tipados y sabes cuándo usar Server y Client Components. Desde ahora, lo que se ve en pantalla puede ser tuyo. Sigue con confianza.",
  },
  "nodejs-express": {
    author: AUTOR,
    role: ROL,
    text: "Tu API ya tiene rutas, validación, autenticación y manejo de errores. Eso es mucho más que hacer que funcione: es hacerlo bien. Ahora el frontend y el backend pueden hablar.",
  },
  "supabase-firebase": {
    author: AUTOR,
    role: ROL,
    text: "Ya sabes guardar datos y protegerlos con reglas de seguridad. Recuerda siempre que la seguridad vive en la base de datos, no solo en la pantalla. Excelente trabajo con el CRUD.",
  },
  notion: {
    author: AUTOR,
    role: ROL,
    text: "Documentar bien es una forma de trabajar en equipo. Lo que dejes claro hoy le ahorrará horas a quien llegue después, y quizás a ti mismo dentro de un mes.",
  },
  make: {
    author: AUTOR,
    role: ROL,
    text: "Ya conectas aplicaciones sin escribir código. Lo más valioso ahora es detectar qué tareas repetitivas de tu día a día se pueden automatizar. Busca una y pruébala.",
  },
  n8n: {
    author: AUTOR,
    role: ROL,
    text: "Tu primer flujo ya recibe, valida y responde. Con webhooks y nodos tienes una herramienta muy poderosa para el equipo. Úsala con criterio y guarda siempre tus credenciales de forma segura.",
  },
  "ia-gemini-studio": {
    author: AUTOR,
    role: ROL,
    text: "Ya usas la IA como asistente: prompts claros, claves protegidas y respuestas verificadas. Esa combinación marca la diferencia. Úsala con criterio y revisa siempre lo que produce.",
  },
};

const MENSAJE_POR_DEFECTO: MentorMessage = {
  author: AUTOR,
  role: ROL,
  text: "¡Felicidades por completar este módulo! Cada paso que das te acerca a aportar al equipo. Sigue adelante.",
};

export function getMentorMessage(slug: string): MentorMessage {
  return MENTOR_MESSAGES[slug] ?? MENSAJE_POR_DEFECTO;
}