export interface ModuleLesson {
  id: string;
  title: string;
  duration: string;
  summary: string;
  keyPoints: string[];
  codeTitle?: string;
  codeLanguage?: string;
  codeSnippet?: string;
}

export interface ModuleQuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface ModuleResource {
  label: string;
  url: string;
  type: "Documentación" | "Guía" | "Plantilla" | "Referencia";
}

export interface OnboardingModule {
  id: string;
  order: number;
  slug: string;
  technology: string;
  shortTitle: string;
  category: string;
  icon: string;
  accentColor: string;
  estimatedTime: string;
  whatInternLearns: string;
  suggestedFormat: string;
  overview: string;
  objectives: string[];
  lessons: ModuleLesson[];
  practiceTitle: string;
  practiceDescription: string;
  practiceChecklist: string[];
  evidencePlaceholder: string;
  quiz: ModuleQuizQuestion[];
  resources: ModuleResource[];
}

export const ONBOARDING_MODULES: OnboardingModule[] = [
  {
    id: "mod-1-github",
    order: 1,
    slug: "github",
    technology: "GitHub",
    shortTitle: "GitHub",
    category: "Control de versiones",
    icon: "account_tree",
    accentColor: "#18181B",
    estimatedTime: "45 min",
    whatInternLearns: "Control de versiones, flujo de ramas, pull requests",
    suggestedFormat: "Video + guía + reto de commit/PR",
    overview:
      "Aprende a trabajar de forma colaborativa y segura usando Git y GitHub. Dominarás el ciclo completo de creación de ramas, commits atómicos, sincronización con el repositorio remoto y apertura de Pull Requests listos para revisión de código.",
    objectives: [
      "Configurar Git local y conectar tu cuenta de GitHub correctamente.",
      "Aplicar un flujo de trabajo basado en ramas sin afectar la rama principal.",
      "Escribir mensajes de commit claros, pequeños y trazables.",
      "Crear Pull Requests descriptivos y resolver comentarios de revisión.",
    ],
    lessons: [
      {
        id: "gh-l1",
        title: "¿Qué es GitHub?",
        duration: "5 min",
        summary:
          "Imagina que es como un repositorio gigante donde puedes almacenar, compartir y colaborar en proyectos de programación. GitHub utiliza un sistema de control de versiones llamado Git. Git te permite crear \"versiones\" de tu código, llamadas \"commits\". Cada commit es como una instantánea de tu proyecto en un momento dado. Al subir cambios en tu código al repositorio, creas un nuevo commit y una nueva instantánea del código.",
        keyPoints: [
          "Permite la COLABORACIÓN facilitando el trabajo en equipo al permitir a varias personas trabajar en un proyecto al mismo tiempo.",
          "Actúa como RESPALDO. Si no dispones de tu computadora, igualmente puedes acceder a tu código desde cualquier lado.",
          "TIP: también funciona como portfolio público. Los reclutadores pueden ver tus proyectos.",
        ]
      },
      {
        id: "gh-l2",
        title: "Términos importantes de Github",
        duration: "5 min",
        summary:
          "A continuación, vamos a repasar terminología relevante dentro de GitHub",
        keyPoints: [
          "Repositorio (Repository): lugar donde se almacena un proyecto, que puede incluir código, archivos relacionados, documentación y más. Existen repositorios públicos (visibles para todos) y privados (acceso restringido).",
          "Commits: Cada vez que realizas un cambio en tu código y lo subes al repositorio (haces \"commit\"). Permite generar como un historial de versiones del proyecto.",
          "Branches (Ramas): Permiten trabajar en diferentes versiones del proyecto al mismo tiempo. Por ejemplo, puedes tener una rama principal (main) y otra para desarrollar una nueva característica.",
          "Pull Requests: Una herramienta para proponer cambios de una rama a otra, normalmente para revisión antes de fusionarlos (merge). Un buen PR explica qué se hizo, por qué se hizo y cómo probarlo.",
          "Issues: son tickets que permiten para documentar tareas, errores o mejoras dentro de un proyecto, además de rastrear su estado.",
          "README (o README.md): es uno de los elementos más importantes en un proyecto, sirve como la introducción y guía principal para quienes interactúan con él. Su función principal es proporcionar información esencial sobre el proyecto de manera clara y accesible."
        ]
      },
      {
        id: "gh-l3",
        title: "Comandos importantes de Git",
        duration: "10 min",
        summary:
          "Los comandos de Git son las instrucciones que uno escribe en la terminal para decirle a Git qué hacer con tu proyecto. Todos empiezan con la palabra git, seguida de la acción que uno quiere realizar. A continuación, vamos a repasar comandos relevantes dentro de Git",
        keyPoints: [
          "git status: muestra qué archivos cambiaron y cuáles están listos para commitear.",
          "git diff: muestra las diferencias línea por línea de los cambios realizados.",
          "git log: muestra el historial de commits.",
          "git add . : prepara todos los cambios de la carpeta actual.",
          "git commit -m \"mensaje\": crea el commit con los cambios preparados.",
          "git branch: lista las ramas locales.",
          "git branch <nombre>: crea una rama nueva.",
          "git checkout <rama>: cambia de rama.",
          "git checkout -b <rama>: crea una rama y se cambia a ella.",
          "git merge <rama>: integra la rama indicada en la rama actual.",
          "git push: sube tus commits al remoto.",
          "git push -u origin <rama>: sube una rama por primera vez y la deja vinculada.",
          "git fetch: descarga los cambios del remoto sin aplicarlos.",
          "git pull: descarga los cambios del remoto y los integra (fetch + merge).",
        ]
      },
      {
        id: "gh-l4",
        title: "Primeros pasos: crear cuenta de GItHub y descargar Git",
        duration: "10 min",
        summary:
          "El primer paso para usar GitHub es crearse una cuenta. GitHub es el sitio donde vas a guardar tus proyectos en la nube, compartirlos con otras personas y armar un perfil público que muestre tu trabajo. Pero la cuenta sola no alcanza: para que tu computadora pueda manejar el historial de cambios de tu código y comunicarse con GitHub, también necesitás instalar Git, la herramienta que hace el control de versiones. Dicho simple, Git es el programa que usás en tu máquina y GitHub es el servicio en la nube donde subís lo que hacés con Git. En esta lección vamos a dejar las dos cosas listas.",
        keyPoints: [],
        codeTitle: "Crear cuenta en Github y descargar Git",
        codeLanguage: "bash",
        codeSnippet: `#1. Crear cuenta de GitHub en https://github.com/.

#2. Descargar Git en https://git-scm.com/

#3. Configurar el VS Code
Ingresar a la terminal de Visual estos comandos usando los datos de la cuenta previamente creada en Git hub:

> git config --global user.name: "Tu Nombre”
> git config --global user.email: tu-email@example.com

Para verificar el funcionamiento correcto de Git Hub después de la instalación:
> git --version

#4. Conectar Git con Github
Para subir código tienes que autenticarte. Hay dos caminos habituales:
  HTTPS con token
  SSH
`,
      },
      {
        id: "gh-l5",
        title: "Primeros pasos: crear y clonar un repositorio",
        duration: "10 min",
        summary:
          "Una vez que tienes tu cuenta y Git instalado, el siguiente paso es crear tu primer repositorio. Como ya vimos, un repositorio es la carpeta de un proyecto con todo su historial de cambios. Crearlo en GitHub te da un lugar en la nube donde vive tu código, y clonarlo lo trae a tu computadora para que puedas trabajar localmente y después subir los cambios. En esta lección vamos a hacer ese recorrido completo: crear el repo y bajarlo a tu máquina. En esta lección vamos a hacer ese recorrido completo: crear el repo y bajarlo a tu máquina.",
        keyPoints: [],
        codeTitle: "Crear y clonar un repositorio",
        codeLanguage: "bash",
        codeSnippet: `#1. Crear el repositorio
Una vez creada la cuenta, ingresa a Git hub y:
  1. Haz clic en el botón New o Nuevo Repositorio.
  2. Llena los campos:
      o Repository name: Nombre del repositorio.
      o Description: Descripción opcional. 
      o Selecciona Public o Private. 
      o Marca la casilla de agregar Readme
  3. Haz clic en Create repository.

#2. Clonar el repositorio
  1. Ingresa al lugar donde alojara su proyecto
  2. Haz clic derecho
  3. Elige la opción Abrir en Terminal
  4. Después de haber creado el repositorio, en GitHub, en la parte derecha aparecerá la opción:
  CODE, donde al clickear se abrirá una opción donde mostrará una URL.
  5. Copiar la URL y en el CMD anteriormente abierto, poner el siguiente comando junto a la URL:
  > git clone https://github.com/DEINSA/repositorioDEINSA.git

Una vez terminado lo anterior, estás listo para interactuar con tu repositorio.
`,
      },
      {
        id: "gh-l6",
        title: "Flujo diario con Git y GitHub",
        duration: "12 min",
        summary:
          "Cuando trabajas en un proyecto, no escribes código directamente sobre la versión \"oficial\" (main). Lo que se hace es trabajar en una rama aparte, guardar tu progreso con commits, subirlo a GitHub y pedir que lo revisen con un pull request. Recién cuando se aprueba, tu trabajo se integra a main.",
        keyPoints: [
          "Así el código principal siempre se mantiene estable, y cada cambio queda registrado, revisado y es reversible.",
          "El ciclo tiene cinco momentos: sincronizar → ramificar → trabajar y guardar → subir → integrar.",
          "Agrupa cambios relacionados en commits pequeños con prefijos claros (feat, fix, docs)."
        ],
        codeTitle: "Flujo diario con Git y Github",
        codeLanguage: "bash",
        codeSnippet: `#1. Sincronizar - Asegura que arrancas con la última versión del proyecto, para evitar conflictos más adelante.
> git checkout main
> git pull

#2. Crear una rama - Abre una línea de trabajo paralela, aislada de main. Ahí puedes romper y probar sin afectar a nadie.
> git checkout -b feature/nombre-descriptivo

#3. Trabajar y guardar cambios - Mientras programas, revisas qué cambió, eliges qué archivos van al próximo commit y creas el commit (una "foto" del proyecto con un mensaje explicativo).
> git status                      # ver qué archivos cambiaron
> git diff                        # ver los cambios línea por línea
> git add .                       # preparar los cambios para el commit
> git commit -m "Describe qué cambiaste"

#4. Subir la rama a GitHub - Envía tus commits al repositorio remoto, así quedan respaldados y visibles para el equipo.
> git push -u origin feature/nombre-descriptivo.

#5. Abrir el pull request - Le pides al equipo que revise tus cambios antes de integrarlos. Esto se hace en la web de GitHub (botón "Compare & pull request"), no con comandos. 
Si te piden correcciones, vuelves a la rama y repites el paso 3 y el 4. El PR se actualiza solo.

#6. Integrar y limpiar - Una vez aprobado, se hace el merge desde GitHub. Después, vuelves a main, traes la versión actualizada y borras la rama que ya no necesitas.
> git checkout main
> git pull
> git branch -d feature/nombre-descriptivo`,
      },
      {
        id: "gh-l7",
        title: "Trabajo en equipo con distintas ramas",
        duration: "12 min",
        summary:
          "Cuando varias personas trabajan sobre el mismo código, las ramas son lo que evita que se pisen entre sí. Cada persona trabaja en su propia línea de desarrollo y, cuando termina, integra sus cambios al resto. El objetivo es que main siempre esté estable y que el trabajo en paralelo no genere caos. Para que funcione, el equipo tiene que ponerse de acuerdo en cómo usar las ramas. Esa convención se llama flujo de trabajo. Los siguientes son tips para facilitar el trabajo en equipo utilizando branches.",
        keyPoints: [
          "Ramas cortas y enfocadas: una rama, una tarea. Cuanto más tiempo se extienda una rama, más difícil es el merge ya que otra gente habrá integrado sus cambios.",
          "Actualiza tu rama seguido con los cambios de main.",
          "Commits chicos y con mensajes claros: explican el qué y el por qué.",
          "Usa pull requests siempre, incluso para cambios chicos, para que otra persona revise.",
          "Prueba antes de subir: corre los tests localmente.",
          "Comunicate: si dos personas van a tocar el mismo archivo, avisen.",
          "Borra las ramas ya integradas, para que el repositorio no se llene de ramas muertas.",
          "NO commitees directo a main.",
          ],
        codeTitle: "Trabajo en equipo con distintas ramas",
        codeLanguage: "bash",
        codeSnippet: `#El ciclo de trabajo en equipo - Cada persona parte de main actualizado, trabaja en su rama y mantiene su rama al día mientras otros integran cambios.
> git checkout main
> git pull                              #Traigo los últimos cambios de main remoto a mi main local
> git checkout -b feature/mi-tarea      #Creo una nueva rama a partir de mi main local actualizado
> git push -u origin feature/mi-tarea   #Luego de programar y commitear, subo los cambios al repositorio

#Mantener tu rama actualizada - Si otros integraron cambios en main mientras trabajabas, conviene traerlos seguido para detectar conflictos temprano, cuando son chicos.
> git fetch origin
> git merge origin/main`,
      },
      {
        id: "gh-l8",
        title: "Integrar cambios mediante Pull Requests",
        duration: "12 min",
        summary:
          "Cuando trabajas en un proyecto con otras personas (o incluso solo, para ordenarte), no conviene hacer los cambios directamente sobre la rama principal. Lo habitual es crear una rama aparte, trabajar ahí y, cuando terminas, pedir que tus cambios se incorporen a la principal. Ese pedido se llama Pull Request (PR). Un PR permite que otras personas revisen tu código, dejen comentarios y lo aprueben antes de que se fusione con el proyecto. En esta lección vamos a revisar algunos tips para hacer buenos PRs y recorrer todo el proceso: crear una rama, subir cambios y abrir el PR.",
        keyPoints: [
          "Hacé PRs chicos y enfocados. Un PR que cambia una sola cosa es más fácil de revisar y se aprueba más rápido que uno gigante con diez cambios mezclados.",
"Escribí un buen título y descripción. Explicá qué cambiaste, por qué y cómo probarlo. Quien revisa te lo va a agradecer.",
"Revisá tu propio PR antes de pedir revisión. Mirá la pestaña Files changed y fijate que no haya código de debug, archivos de más o comentarios olvidados.",
"Usá nombres de rama descriptivos. agregar-login o fix-error-footer dicen mucho más que cambios o prueba2.",
"Hacé commits con mensajes claros. Un historial legible ayuda a entender el PR paso a paso.",
"Mantené tu rama actualizada. Si main avanzó, traé esos cambios (git pull origin main desde tu rama) para evitar conflictos al momento del merge.",
"Nunca trabajes directo sobre main. Siempre creá una rama nueva para cada cambio.",
          ],
        codeTitle: "Integrar cambios mediante pull requests",
        codeLanguage: "bash",
        codeSnippet: `#1. Crear una rama
  Ubicate en la carpeta de tu repositorio clonado y crea una rama nueva para tu cambio:

  > git checkout -b mi-nueva-funcionalidad

#2. Hacer cambios y subirlos
  Modifica o crea los archivos que necesites. Agrega los cambios y haz el commit:

  > git add .
  > git commit -m "Agrega la pantalla de login"

  Sube la rama a GitHub:

  > git push -u origin mi-nueva-funcionalidad
  
#3: Abrir el Pull Request
  o Entra a tu repositorio en github.com. Ve a la sección en Compare & pull request.
  o Verifica que la rama base sea main (a donde van los cambios) y que la rama compare sea la tuya.
  o Escribe un título claro y una descripción que explique qué cambiaste y por qué.
  o Opcionalmente, asigna Reviewers (quienes van a revisar) en el panel de la derecha.
  o Haz clic en Create pull request.

#4. Revisión y merge
  o Quien revise puede dejar comentarios o pedir cambios. Si te piden ajustes, hazlos en la misma rama, con nuevos commit y push: el PR se actualiza solo.
  o Cuando todo está aprobado, haz clic en Merge pull request y luego en Confirm merge.
  o Después puedes borrar la rama desde el botón Delete branch y actualizar tu copia local:

  > git checkout main
  > git pull`,
      },
    ],
    practiceTitle: "Reto: tu primer aporte de punta a punta",
    practiceDescription:
      "Crea un repositorio propio con README, abre un Issue describiendo una mejora y trabaja en una rama nueva a partir de main actualizado. Realiza al menos dos commits siguiendo la convención semántica (feat, fix, docs). Simula el trabajo de un compañero editando main desde la web de GitHub y trae esos cambios a tu rama con git fetch y git merge. Finalmente, sube tu rama, abre un Pull Request que cierre el Issue, revisa tus propios cambios, haz el merge y deja tu copia local limpia y actualizada.",
    practiceChecklist: [
      "Cree el repositorio con README, clonelo y configure su nombre y email con git config.",
      "Abra un Issue que describe la tarea y trabaje en una rama con nombre descriptivo, sin commitear directo a main.",
      "Realice al menos dos commits con mensajes semánticos y verifique con git status y git diff antes de cada uno.",
      "Edite el README en main desde Github",
      "Actualice su rama con los cambios de main usando git fetch origin y git merge origin/main.",
      "Suba su rama con git push -u y abra un Pull Request con título claro, descripción e informando que issue cierra.",
      "Revise su PR en Files changed, haga el merge, borre la rama y actualice su main local con git pull.",
    ],
    evidencePlaceholder: "Enlace a tu Pull Request o repositorio en GitHub (ej. https://github.com/org/repo/pull/12)",
    quiz: [
      {
        id: "gh-q1",
        question: "¿Cuál es el objetivo principal de trabajar en una rama separada en lugar de hacer commits directos en main?",
        options: [
          "Evitar usar git push en el proyecto.",
          "Aislar cambios en desarrollo para revisarlos mediante Pull Request sin romper la rama principal.",
          "Eliminar automáticamente el historial anterior del repositorio.",
        ],
        correctIndex: 1,
        explanation: "Las ramas aíslan el trabajo en progreso y permiten revisión de código antes de integrar a main o dev.",
      },
      {
        id: "gh-q2",
        question: "¿Qué comando agrega un archivo específico al área de preparación (staging) antes de crear un commit?",
        options: ["git commit -a", "git add <ruta-del-archivo>", "git branch <ruta-del-archivo>"],
        correctIndex: 1,
        explanation: "git add mueve los cambios seleccionados al staging area para incluirlos en el próximo commit.",
      },
      {
        id: "gh-q3",
        question: "¿Qué debe contener un buen Pull Request en un equipo de desarrollo?",
        options: [
          "Únicamente la palabra 'cambios' sin descripción.",
          "Resumen claro de qué se implementó, contexto y evidencia o pasos de prueba.",
          "Archivos .env y contraseñas de prueba para facilitar la revisión.",
        ],
        correctIndex: 1,
        explanation: "Un PR documentado acelera la revisión y deja trazabilidad técnica para todo el equipo.",
      },
            {
        id: "gh-q4",
        question: "¿Cuál es la diferencia entre Git y GitHub?",
        options: [
          "Git es el servicio en la nube y GitHub es el programa que se instala en tu computadora.",
          "Git es el programa de control de versiones que usás en tu máquina y GitHub es el servicio en la nube donde subís tus repositorios.",
          "Son dos nombres distintos para exactamente la misma herramienta.",
        ],
        correctIndex: 1,
        explanation: "Git maneja el historial de cambios de forma local; GitHub es la plataforma en la nube para almacenar, compartir y colaborar en esos repositorios.",
      },
      {
        id: "gh-q5",
        question: "¿Qué es un commit?",
        options: [
          "Una instantánea del proyecto en un momento dado, que queda registrada en el historial.",
          "Una línea de trabajo paralela aislada de la rama principal.",
          "Un pedido para que otras personas revisen tu código antes de integrarlo.",
        ],
        correctIndex: 0,
        explanation: "Cada commit es una 'foto' del proyecto con un mensaje explicativo. La suma de commits forma el historial de versiones.",
      },
      {
        id: "gh-q6",
        question: "Tu computadora se rompió, pero ya habías subido tu proyecto a GitHub. ¿Qué ventaja te da esto?",
        options: [
          "Ninguna: si se rompe la computadora se pierde el proyecto igual.",
          "Tenés que recrear el proyecto desde cero, pero GitHub te guarda el nombre.",
          "Podés acceder a tu código desde otra computadora, porque GitHub actúa como respaldo.",
        ],
        correctIndex: 2,
        explanation: "GitHub funciona como respaldo en la nube: podés acceder y clonar tu código desde cualquier lugar.",
      },
      {
        id: "gh-q7",
        question: "Encontraste un error en el proyecto y querés documentarlo para que el equipo pueda rastrear su estado. ¿Qué herramienta de GitHub corresponde usar?",
        options: [
          "Un Issue, que sirve para documentar tareas, errores o mejoras.",
          "Un README, que sirve para registrar los errores del proyecto.",
          "Un commit con el mensaje 'error encontrado'.",
        ],
        correctIndex: 0,
        explanation: "Los Issues son tickets para documentar tareas, errores o mejoras y rastrear su estado dentro del proyecto.",
      },
      {
        id: "gh-q8",
        question: "¿Cuál es la función principal del archivo README?",
        options: [
          "Guardar las contraseñas y variables de entorno del proyecto.",
          "Registrar automáticamente todos los commits realizados.",
          "Ser la introducción y guía principal del proyecto, con información esencial para quien lo visite.",
        ],
        correctIndex: 2,
        explanation: "El README es la página de presentación del proyecto: explica de qué trata y cómo usarlo de forma clara y accesible.",
      },
      {
        id: "gh-q9",
        question: "Para subir código a GitHub desde tu computadora necesitás autenticarte. ¿Cuáles son los dos caminos habituales?",
        options: [
          "Email y huella digital.",
          "HTTPS con token o SSH.",
          "FTP o Telnet.",
        ],
        correctIndex: 1,
        explanation: "Los dos métodos habituales son HTTPS con un token de acceso personal y SSH con un par de claves.",
      },
      {
        id: "gh-q10",
        question: "Modificaste varios archivos y querés revisar los cambios línea por línea antes de hacer el commit. ¿Qué comando usás?",
        options: [
          "git diff",
          "git log",
          "git branch",
        ],
        correctIndex: 0,
        explanation: "git diff muestra las diferencias línea por línea. git log muestra el historial de commits y git branch lista las ramas.",
      },
      {
        id: "gh-q11",
        question: "¿Qué diferencia hay entre git fetch y git pull?",
        options: [
          "git fetch integra los cambios en tu rama y git pull solo los descarga.",
          "No hay diferencia, son comandos idénticos.",
          "git fetch descarga los cambios del remoto sin aplicarlos; git pull los descarga y además los integra (fetch + merge).",
        ],
        correctIndex: 2,
        explanation: "fetch solo trae la información del remoto para que puedas revisarla; pull hace fetch y luego merge sobre tu rama actual.",
      },
      {
        id: "gh-q12",
        question: "Terminaste de commitear en la rama feature/login y es la primera vez que la subís a GitHub. ¿Qué comando corresponde?",
        options: [
          "git pull origin feature/login",
          "git push -u origin feature/login",
          "git merge feature/login",
        ],
        correctIndex: 1,
        explanation: "git push -u origin <rama> sube la rama por primera vez y la deja vinculada al remoto, así los siguientes push se hacen con git push a secas.",
      },
      {
        id: "gh-q13",
        question: "Instalaste Git y querés que tus commits queden asociados a tu cuenta de GitHub. ¿Qué comandos ejecutás?",
        options: [
          "git config --global user.name \"Tu Nombre\" y git config --global user.email \"tu@email.com\"",
          "git init --name \"Tu Nombre\" y git init --email \"tu@email.com\"",
          "git login --user \"Tu Nombre\" --password \"tu@email.com\"",
        ],
        correctIndex: 0,
        explanation: "git config --global define el nombre y el email con los que se firman tus commits. Conviene usar el mismo email de tu cuenta de GitHub.",
      },
      {
        id: "gh-q14",
        question: "Terminaste de instalar Git y querés comprobar que quedó funcionando. ¿Qué comando usás?",
        options: [
          "git status",
          "git clone",
          "git --version",
        ],
        correctIndex: 2,
        explanation: "git --version muestra la versión instalada; si responde, Git quedó instalado correctamente.",
      },
      {
        id: "gh-q15",
        question: "Creaste un repositorio en GitHub con un README y ahora querés trabajar en él desde tu computadora. ¿Qué hacés?",
        options: [
          "Crear una carpeta vacía y copiar los archivos a mano desde el navegador.",
          "Copiar la URL desde el botón Code y ejecutar git clone <url> en la terminal.",
          "Ejecutar git push sin haber descargado nada.",
        ],
        correctIndex: 1,
        explanation: "git clone trae el repositorio completo, con su historial, a tu máquina. La URL se obtiene en el botón verde Code.",
      },
      {
        id: "gh-q16",
        question: "Vas a empezar una tarea nueva en un proyecto en equipo. ¿Cuál es la secuencia correcta para arrancar?",
        options: [
          "git checkout main → git pull → git checkout -b feature/mi-tarea",
          "Editar los archivos directamente en main y crear la rama recién al momento de commitear.",
          "git push -u origin main → git branch -d main",
        ],
        correctIndex: 0,
        explanation: "Primero se sincroniza main con la última versión del remoto y recién después se crea la rama de trabajo, para evitar conflictos más adelante.",
      },
      {
        id: "gh-q17",
        question: "Hace varios días que trabajás en tu rama y otras personas integraron cambios en main. ¿Cómo traés esos cambios a tu rama para detectar conflictos temprano?",
        options: [
          "Borrás tu rama y empezás todo de nuevo.",
          "Hacés un commit directo en main con el mensaje 'actualizar'.",
          "Ejecutás git fetch origin y git merge origin/main estando en tu rama.",
        ],
        correctIndex: 2,
        explanation: "Actualizar tu rama seguido con los cambios de main hace que los conflictos aparezcan cuando todavía son chicos y fáciles de resolver.",
      },
      {
        id: "gh-q18",
        question: "Abriste un Pull Request y quien lo revisó te pidió algunos ajustes. ¿Qué hacés?",
        options: [
          "Cerrás el PR y abrís uno nuevo desde cero.",
          "Hacés los cambios en la misma rama, con nuevos commit y push: el PR se actualiza solo.",
          "Hacés los ajustes directamente en main para ir más rápido.",
        ],
        correctIndex: 1,
        explanation: "El PR está asociado a la rama, así que cualquier commit nuevo que subas a esa rama aparece automáticamente en el PR.",
      },
      {
        id: "gh-q19",
        question: "Tu Pull Request fue aprobado y ya se hizo el merge en GitHub. ¿Qué comandos usás para limpiar y actualizar tu copia local?",
        options: [
          "git checkout main → git pull → git branch -d feature/mi-tarea",
          "git push -u origin main → git branch feature/mi-tarea",
          "git merge feature/mi-tarea → git fetch",
        ],
        correctIndex: 0,
        explanation: "Volvés a main, traés la versión actualizada con git pull y borrás la rama ya integrada para que el repositorio no se llene de ramas muertas.",
      },
      {
        id: "gh-q20",
        question: "Arreglaste un error en la validación del login. ¿Cuál de estos mensajes de commit sigue mejor la convención semántica y es más claro?",
        options: [
          "cambios",
          "arreglos varios y otras cosas",
          "fix: corrige la validación del campo email en el login",
        ],
        correctIndex: 2,
        explanation: "Un prefijo claro (feat, fix, docs) junto a una descripción concreta del cambio hace que el historial sea fácil de leer.",
      },
    ],
    resources: [
      { label: "Documentación oficial de GitHub Docs", url: "https://docs.github.com/es", type: "Documentación" },
      { label: "Guía de flujo GitHub Flow", url: "https://docs.github.com/es/get-started/using-github/github-flow", type: "Guía" },
    ],
  },
  {
    id: "mod-2-react-nextjs",
    order: 2,
    slug: "react-nextjs",
    technology: "React / Next.js",
    shortTitle: "React / Next.js",
    category: "Frontend con TypeScript",
    icon: "web",
    accentColor: "#2563EB",
    estimatedTime: "60 min",
    whatInternLearns: "Componentes, rutas, hooks, consumo de APIs (con TypeScript)",
    suggestedFormat: "Tutorial interactivo + mini proyecto",
    overview:
      "Domina el desarrollo de interfaces modernas con React y Next.js App Router usando TypeScript estricto. Aprenderás a estructurar componentes reutilizables, gestionar rutas, aplicar hooks esenciales y consumir APIs de manera tipada y segura.",
    objectives: [
      "Diseñar componentes tipados con interfaces TypeScript claras y reutilizables.",
      "Organizar rutas y layouts con Next.js App Router (Server y Client Components).",
      "Manejar estado local, efectos y memoización con useState, useEffect y useMemo.",
      "Consumir APIs REST con manejo de carga, errores y validación de tipos.",
    ],
    lessons: [
      {
        id: "ts-l1",
        title: "TypeScript esencial",
        duration: "10 min",
        summary:
          "TypeScript es JavaScript con tipos. Los tipos te permiten describir qué forma tienen tus datos (un texto, un número, un objeto con ciertas propiedades) y el editor te avisa de los errores mientras escribes, antes de ejecutar el programa. Esto evita bugs típicos como llamar a una función con un argumento equivocado o acceder a una propiedad que no existe. En esta lección vamos a ver los tipos básicos, cómo describir objetos con interface y type, y cómo combinar tipos con uniones.",
        keyPoints: [
          "Tipos básicos: string, number, boolean, arrays (string[]) y objetos. TypeScript puede inferir muchos tipos solo, así que no hace falta anotar todo.",
          "interface describe la forma de un objeto y se puede extender. type es más flexible y permite uniones y combinaciones. Para props de componentes, cualquiera de los dos funciona: lo importante es ser consistente en el equipo.",
          "Las uniones (string | number) permiten que un valor tenga más de un tipo. Con strings literales ('admin' | 'user') limitás los valores posibles y evitás errores de tipeo.",
          "Propiedades opcionales con ?: indican que el dato puede no estar. TypeScript te obliga a contemplar ese caso antes de usarlo.",
          "Evitá any: desactiva el chequeo de tipos y pierde el sentido de usar TypeScript. Si no sabés el tipo, usá unknown y verificalo antes de usarlo.",
        ],
        codeTitle: "Tipos básicos, interface y uniones",
        codeLanguage: "typescript",
        codeSnippet: `# 1. Tipos básicos
const nombre: string = "Deinsa";
const edad: number = 34;
const activo: boolean = true;
const tecnologias: string[] = ["React", "TypeScript"];

# 2. Describir un objeto con interface
interface Usuario {
  id: number;
  nombre: string;
  email: string;
  telefono?: string; // opcional
}

const usuario: Usuario = {
  id: 1,
  nombre: "Deinsa",
  email: "deinsa@example.com",
};

# 3. Uniones y strings literales con type
type Rol = "admin" | "editor" | "lector";
type Id = string | number;

let rol: Rol = "admin";
rol = "superadmin"; // Error: no es un valor permitido

# 4. Funciones con parámetros y retorno tipados
function saludar(user: Usuario): string {
  return \`Hola, \${user.nombre}\`;
}

# 5. Manejar un valor opcional
function mostrarTelefono(user: Usuario): string {
  return user.telefono ?? "Sin teléfono";
}`,
      },
      {
        id: "ts-l2",
        title: "Componentes React tipados",
        duration: "12 min",
        summary:
          "Un componente de React es una función que recibe props y devuelve una interfaz. Si tipás esas props con una interface, el editor te autocompleta, te avisa si te olvidas una prop obligatoria y documenta el componente sin escribir una línea de documentación. En esta lección vamos a ver cómo tipar props, children, valores por defecto y eventos como onClick u onChange.",
        keyPoints: [
          "Define una interface para las props del componente (por convención, NombreProps) y usala en el parámetro de la función.",
          "Las props opcionales se marcan con ? y se les puede dar un valor por defecto al desestructurar.",
          "Para el contenido anidado utiliza children con el tipo React.ReactNode, que acepta texto, elementos, arrays o null.",
          "Los eventos tienen sus propios tipos: React.MouseEvent para clicks y React.ChangeEvent<HTMLInputElement> para inputs. Para los handlers que recibe como prop, tipá la función: (id: number) => void.",
          "useState infiere el tipo del valor inicial. Cuando arranca vacío o en null, indicalo con genéricos: useState<Usuario | null>(null).",
        ],
        codeTitle: "Props, children y eventos tipados",
        codeLanguage: "tsx",
        codeSnippet: `import { useState } from "react";

# 1. Props tipadas con valores opcionales
interface TarjetaUsuarioProps {
  nombre: string;
  email: string;
  activo?: boolean; // opcional
  onSeleccionar: (email: string) => void; // función como prop
}

function TarjetaUsuario({
  nombre,
  email,
  activo = true, // valor por defecto
  onSeleccionar,
}: TarjetaUsuarioProps) {
  return (
    <div>
      <h3>{nombre}</h3>
      <p>{email}</p>
      <span>{activo ? "Activo" : "Inactivo"}</span>
      <button onClick={() => onSeleccionar(email)}>Seleccionar</button>
    </div>
  );
}

# 2. children tipado
interface PanelProps {
  titulo: string;
  children: React.ReactNode;
}

function Panel({ titulo, children }: PanelProps) {
  return (
    <section>
      <h2>{titulo}</h2>
      {children}
    </section>
  );
}

# 3. Eventos y estado tipados
function Buscador() {
  const [texto, setTexto] = useState<string>("");

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTexto(e.target.value);
  };

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    console.log("Buscando:", texto);
  };

  return (
    <Panel titulo="Buscar usuarios">
      <input value={texto} onChange={handleChange} />
      <button onClick={handleClick}>Buscar</button>
      <TarjetaUsuario
        nombre="Deinsa"
        email="deinsa@example.com"
        onSeleccionar={(email) => console.log(email)}
      />
    </Panel>
  );
}`,
      },
      {
        id: "ts-l3",
        title: "Componentes reutilizables",
        duration: "12 min",
        summary:
          "Un componente es reutilizable cuando sirve en muchos lugares sin tener que copiarlo y modificarlo. Para lograrlo, TypeScript te ayuda a definir variantes controladas (por ejemplo, un botón primario o secundario), a componer componentes chicos en otros más grandes y a escribir componentes genéricos que funcionan con distintos tipos de datos. En esta lección vamos a ver esas tres herramientas con ejemplos concretos.",
        keyPoints: [
          "Variantes con uniones de strings: type Variante = 'primario' | 'secundario' limita las opciones y el editor las autocompleta.",
          "Extiende las props nativas de HTML con React.ComponentPropsWithoutRef<'button'> para que tu componente acepte onClick, disabled, type y demás sin redefinirlos.",
          "Es preferible la composición: arma componentes chicos con una única responsabilidad y combinalos con children en lugar de crear uno gigante con decenas de props.",
          "Los genéricos (<T>) permiten que un componente funcione con cualquier tipo de dato manteniendo el chequeo de tipos. Ideales para listas, tablas y selectores.",
          "Evita la sobre-ingeniería: generaliza cuando tengas al menos dos usos reales, no antes.",
        ],
        codeTitle: "Variantes, props nativas y genéricos",
        codeLanguage: "tsx",
        codeSnippet: `# 1. Variantes con uniones y props nativas de <button>
type Variante = "primario" | "secundario" | "peligro";

interface BotonProps extends React.ComponentPropsWithoutRef<"button"> {
  variante?: Variante;
}

function Boton({ variante = "primario", children, ...resto }: BotonProps) {
  return (
    <button className={\`btn btn-\${variante}\`} {...resto}>
      {children}
    </button>
  );
}

// Uso: acepta onClick, disabled, type, etc. sin redefinirlos
// <Boton variante="peligro" onClick={eliminar} disabled>Eliminar</Boton>

# 2. Componente genérico: lista que sirve para cualquier tipo de dato
interface ListaProps<T> {
  items: T[];
  renderItem: (item: T) => React.ReactNode;
  getKey: (item: T) => string | number;
}

function Lista<T>({ items, renderItem, getKey }: ListaProps<T>) {
  return (
    <ul>
      {items.map((item) => (
        <li key={getKey(item)}>{renderItem(item)}</li>
      ))}
    </ul>
  );
}

# 3. Uso con distintos tipos
interface Producto {
  id: number;
  nombre: string;
  precio: number;
}

function CatalogoProductos({ productos }: { productos: Producto[] }) {
  return (
    <Lista
      items={productos}
      getKey={(p) => p.id}
      renderItem={(p) => (
        <span>
          {p.nombre} - $\{p.precio}
        </span>
      )}
    />
  );
}

// El mismo componente sirve para strings
// <Lista items={["React", "Next"]} getKey={(s) => s} renderItem={(s) => <b>{s}</b>} />`,
      },
            {
        id: "ts-l4",
        title: "Next.js: estructura, rutas y navegación",
        duration: "14 min",
        summary:
          "React sirve para construir interfaces, pero no te dice cómo organizar rutas, cómo cargar datos en el servidor ni cómo publicar la app. Next.js es un framework construido sobre React que resuelve todo eso. Con el App Router, las carpetas dentro de app/ definen las rutas: cada carpeta es un segmento de la URL y el archivo page.tsx es lo que se muestra en esa ruta. En esta lección vamos a ver la estructura básica de un proyecto, cómo crear rutas estáticas y dinámicas, y cómo navegar entre páginas con Link y useRouter.",
        keyPoints: [
          "React es una librería de UI; Next.js es un framework que agrega enrutamiento, renderizado en el servidor, optimización de imágenes y fuentes, y despliegue.",
          "Las rutas se definen con carpetas dentro de app/. La carpeta app/productos corresponde a la URL /productos, y solo es accesible si contiene un page.tsx.",
          "layout.tsx envuelve las páginas con una estructura compartida (header, footer, estilos). El layout raíz en app/layout.tsx es obligatorio y debe incluir las etiquetas <html> y <body>.",
          "Los componentes dentro de app/ son Server Components por defecto: se ejecutan en el servidor y no envían su JavaScript al navegador. Más adelante vemos cuándo pasar a Client Components.",
          "Ruta dinámica: una carpeta con corchetes, como app/productos/[id]/page.tsx, responde en /productos/1, /productos/2, etc. El valor llega en la prop params, siempre como string.",
          "En las versiones actuales de Next.js, params es una Promise, así que se lee con await params en una página async. Los parámetros de búsqueda (?orden=precio) llegan igual, en searchParams.",
          "Link (de next/link) es la forma estándar de navegar entre páginas. Evita usar <a> para rutas internas porque recarga toda la página.",
          "useRouter (de next/navigation, no de next/router) permite navegar desde código con router.push(). Solo funciona en Client Components, por eso el archivo necesita 'use client'.",
        ],
        codeTitle: "Estructura, rutas dinámicas, Link y useRouter",
        codeLanguage: "tsx",
        codeSnippet: `// Crear el proyecto (en la terminal):
// npx create-next-app@latest mi-app
// (elegir TypeScript y App Router cuando lo pregunte)

// Estructura típica:
// mi-app/
// ├── app/
// │   ├── layout.tsx          -> layout raíz (obligatorio)
// │   ├── page.tsx            -> ruta "/"
// │   └── productos/
// │       ├── page.tsx        -> ruta "/productos"
// │       └── [id]/
// │           └── page.tsx    -> /productos/1, /productos/2...
// ├── components/             -> componentes reutilizables
// └── public/                 -> archivos estáticos

// app/layout.tsx - layout raíz
import type { ReactNode } from "react";

export const metadata = {
  title: "Mi App",
  description: "Mi primera app con Next.js",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <body>
        <header>Mi App</header>
        <main>{children}</main>
      </body>
    </html>
  );
}

// app/productos/page.tsx - listado con links
import Link from "next/link";

const productos = [
  { id: 1, nombre: "Teclado" },
  { id: 2, nombre: "Mouse" },
];

export default function ProductosPage() {
  return (
    <ul>
      {productos.map((p) => (
        <li key={p.id}>
          <Link href={"/productos/" + p.id}>{p.nombre}</Link>
        </li>
      ))}
    </ul>
  );
}

// app/productos/[id]/page.tsx - ruta dinámica
interface ProductoPageProps {
  params: Promise<{ id: string }>;
}

export default async function ProductoPage({ params }: ProductoPageProps) {
  const { id } = await params; // el valor siempre llega como string
  return <h1>Detalle del producto {id}</h1>;
}

// components/BotonVolver.tsx - navegación desde código
"use client";

import { useRouter } from "next/navigation";

export default function BotonVolver() {
  const router = useRouter();

  return (
    <div>
      <button onClick={() => router.back()}>Volver</button>
      <button onClick={() => router.push("/productos")}>Ir al listado</button>
    </div>
  );
}`,
      },
      {
        id: "ts-l5",
        title: "Layouts, loading y error",
        duration: "8 min",
        summary:
          "El App Router reconoce archivos con nombres especiales que resuelven situaciones comunes sin que tengas que programar la lógica a mano: loading.tsx muestra un estado de carga mientras la página obtiene datos y error.tsx captura errores y ofrece reintentar. Además, los layouts se anidan: cada carpeta puede tener el suyo y se envuelven entre sí, de modo que la parte compartida no se vuelve a renderizar al navegar. En esta lección vamos a ver cómo se combinan.",
        keyPoints: [
          "Los layouts se anidan: el layout de app/dashboard/ se renderiza dentro del layout raíz. Al navegar entre páginas hermanas, el layout compartido no se vuelve a montar ni pierde su estado.",
          "layout.tsx siempre recibe children, que es la página (o el layout hijo) que debe renderizar.",
          "loading.tsx se muestra automáticamente mientras la página de esa carpeta carga. Next.js lo usa como fallback de Suspense.",
          "error.tsx captura los errores de esa ruta y sus hijos. Debe ser un Client Component ('use client') y recibe las props error y reset; reset() permite reintentar.",
          "Estos archivos aplican a la carpeta donde están y a sus subcarpetas, así que puedes tener un error.tsx global y otro más específico en una sección.",
        ],
        codeTitle: "Layout anidado, loading y error",
        codeLanguage: "tsx",
        codeSnippet: `// Estructura:
// app/
// ├── layout.tsx                -> layout raíz
// └── dashboard/
//     ├── layout.tsx            -> layout del dashboard (anidado)
//     ├── page.tsx
//     ├── loading.tsx           -> estado de carga
//     └── error.tsx             -> manejo de errores

// app/dashboard/layout.tsx - se renderiza dentro del layout raíz
import type { ReactNode } from "react";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <div>
      <nav>Menú del dashboard</nav>
      <section>{children}</section>
    </div>
  );
}

// app/dashboard/loading.tsx
export default function Loading() {
  return <p>Cargando dashboard...</p>;
}

// app/dashboard/error.tsx - debe ser Client Component
"use client";

interface ErrorProps {
  error: Error;
  reset: () => void;
}

export default function Error({ error, reset }: ErrorProps) {
  return (
    <div>
      <h2>Algo salió mal</h2>
      <p>{error.message}</p>
      <button onClick={() => reset()}>Reintentar</button>
    </div>
  );
}`,
      },
       {
        id: "ts-l6",
        title: "Server vs Client Components",
        duration: "15 min",
        summary:
          "En el App Router, todos los componentes son Server Components por defecto: se ejecutan en el servidor, pueden leer datos directamente y no mandan su JavaScript al navegador, lo que hace las páginas más livianas y rápidas. Pero no tienen acceso a estado, efectos ni eventos del navegador. Para eso existen los Client Components, que se marcan con 'use client' al inicio del archivo y funcionan como los componentes de React que ya conocés. La clave está en saber qué usar en cada caso y cómo combinarlos: la regla general es mantener todo en el servidor y mover al cliente solo lo que necesita interactividad.",
        keyPoints: [
          "Server Component (por defecto): corre en el servidor, puede ser async, acceder a bases de datos o variables secretas y no agrega JavaScript al navegador. No puede usar useState, useEffect ni eventos como onClick.",
          "Client Component ('use client' en la primera línea): se renderiza también en el navegador. Es necesario para useState, useEffect, eventos, useRouter y APIs del navegador como localStorage.",
          "'use client' define una frontera: el archivo y todo lo que importa pasan a ser parte del bundle del cliente. Por eso conviene marcar componentes chicos y no páginas enteras.",
          "Criterio práctico: ¿necesita estado, efectos o eventos? Cliente. ¿Solo muestra datos o los obtiene? Servidor.",
          "Un Server Component puede importar y renderizar Client Components. Un Client Component también puede recibir Server Components como children, lo que permite mantener la mayor parte del árbol en el servidor.",
          "Los secretos (claves de API, credenciales) solo deben usarse en el servidor. Las variables de entorno que empiezan con NEXT_PUBLIC_ se exponen al navegador, así que nunca pongas claves privadas con ese prefijo.",
          "Los datos que pasas de un Server Component a un Client Component como props deben poder serializarse (objetos, strings, números, arrays; no funciones ni instancias de clases).",
        ],
        codeTitle: "Server Component con un Client Component interactivo",
        codeLanguage: "tsx",
        codeSnippet: `// components/BotonLike.tsx - Client Component (necesita estado y eventos)
"use client";

import { useState } from "react";

interface BotonLikeProps {
  likesIniciales: number;
}

export default function BotonLike({ likesIniciales }: BotonLikeProps) {
  const [likes, setLikes] = useState<number>(likesIniciales);

  return (
    <button onClick={() => setLikes(likes + 1)}>
      Me gusta ({likes})
    </button>
  );
}

// app/articulos/page.tsx - Server Component (sin "use client")
import BotonLike from "@/components/BotonLike";

interface Articulo {
  id: number;
  titulo: string;
  likes: number;
}

async function obtenerArticulos(): Promise<Articulo[]> {
  // Se ejecuta en el servidor: acá podrías consultar una base de datos
  // o usar una clave secreta sin exponerla al navegador
  return [
    { id: 1, titulo: "Introducción a Next.js", likes: 12 },
    { id: 2, titulo: "Server vs Client Components", likes: 8 },
  ];
}

export default async function ArticulosPage() {
  const articulos = await obtenerArticulos();

  return (
    <div>
      <h1>Artículos</h1>
      {articulos.map((a) => (
        <article key={a.id}>
          <h2>{a.titulo}</h2>
          {/* Solo el botón viaja como JavaScript al navegador */}
          <BotonLike likesIniciales={a.likes} />
        </article>
      ))}
    </div>
  );
}`,
      },
      {
        id: "ts-l7",
        title: "Efectos con useEffect",
        duration: "15 min",
        summary:
          "Un efecto es código que se ejecuta después de que el componente se renderizó y que interactúa con algo externo a React: el título de la pestaña, un temporizador, un evento del navegador, una suscripción o una llamada a una API. Se escribe con useEffect, que recibe una función y un array de dependencias que le indica cuándo volver a ejecutarse. También puede devolver una función de limpieza (cleanup) para deshacer lo que el efecto dejó abierto. En esta lección vamos a ver los tres comportamientos del array de dependencias, cómo limpiar y cuáles son los errores más comunes.",
        keyPoints: [
          "useEffect(() => { ... }, [dependencias]) ejecuta el efecto después del renderizado. El array de dependencias controla cuándo se vuelve a ejecutar.",
          "Sin array: se ejecuta después de cada renderizado (rara vez es lo que querés). Con array vacío []: se ejecuta una sola vez, al montarse el componente. Con [a, b]: se ejecuta al montarse y cada vez que a o b cambian.",
          "Incluí en el array todos los valores (props, estado, funciones) que el efecto usa. La regla de ESLint react-hooks/exhaustive-deps te avisa cuando falta alguno.",
          "La función de limpieza se ejecuta antes de volver a correr el efecto y cuando el componente se desmonta. Usala para cancelar temporizadores (clearInterval), quitar listeners (removeEventListener) o cancelar suscripciones.",
          "Error común: loop infinito. Pasa cuando el efecto modifica un estado que está en sus propias dependencias, o cuando falta el array y el efecto cambia el estado en cada renderizado.",
          "No uses useEffect para todo: si un valor se puede calcular durante el renderizado, no hace falta un efecto. Y para responder a un click, usá el manejador del evento.",
          "En desarrollo, React en modo Strict ejecuta los efectos dos veces (monta, desmonta y vuelve a montar) para ayudarte a detectar limpiezas faltantes. En producción corre una sola vez.",
          "Los efectos solo existen en Client Components. En Server Components los datos se obtienen directamente, sin useEffect.",
        ],
        codeTitle: "Dependencias, limpieza y errores comunes",
        codeLanguage: "tsx",
        codeSnippet: `"use client";

import { useEffect, useState } from "react";

export default function EjemplosEfectos() {
  const [segundos, setSegundos] = useState(0);
  const [corriendo, setCorriendo] = useState(true);
  const [ancho, setAncho] = useState(0);

  # 1. Dependencias: se ejecuta al montar y cuando "segundos" cambia
  useEffect(() => {
    document.title = "Segundos: " + segundos;
  }, [segundos]);

  # 2. Limpieza: el intervalo se cancela al pausar o al desmontar
  useEffect(() => {
    if (!corriendo) return;

    const id = setInterval(() => {
      setSegundos((prev) => prev + 1); // forma funcional: no depende de "segundos"
    }, 1000);

    return () => clearInterval(id); // cleanup
  }, [corriendo]);

  # 3. Array vacío: se ejecuta una sola vez (suscripción a un evento)
  useEffect(() => {
    const actualizar = () => setAncho(window.innerWidth);
    actualizar();

    window.addEventListener("resize", actualizar);
    return () => window.removeEventListener("resize", actualizar); // cleanup
  }, []);

  return (
    <div>
      <p>Cronómetro: {segundos}s</p>
      <button onClick={() => setCorriendo((c) => !c)}>
        {corriendo ? "Pausar" : "Reanudar"}
      </button>
      <p>Ancho de la ventana: {ancho}px</p>
    </div>
  );
}

// ERRORES COMUNES

// 1. Loop infinito: el efecto cambia un estado y ese estado dispara el efecto
// useEffect(() => {
//   setSegundos(segundos + 1);
// }, [segundos]);

// 2. Olvidar la limpieza: cada render deja un intervalo nuevo abierto
// useEffect(() => {
//   setInterval(() => console.log("tick"), 1000);
// }, []);

// 3. Efecto innecesario: esto se calcula directamente durante el render
// const [doble, setDoble] = useState(0);
// useEffect(() => setDoble(segundos * 2), [segundos]);
// Mejor: const doble = segundos * 2;`,
      },
      {
        id: "ts-l8",
        title: "Memoización con useMemo y useCallback",
        duration: "12 min",
        summary:
          "Cada vez que un componente se renderiza, se vuelve a ejecutar toda su función: se recalculan los valores y se crean funciones nuevas. Casi siempre eso es instantáneo, pero a veces hay un cálculo costoso o un componente hijo que se vuelve a renderizar sin necesidad. La memoización guarda un resultado y lo reutiliza mientras sus dependencias no cambien. useMemo memoriza un valor calculado, useCallback memoriza una función y React.memo evita que un componente se renderice si sus props no cambiaron. En esta lección vamos a ver cómo se usan y, sobre todo, cuándo conviene y cuándo no.",
        keyPoints: [
          "useMemo(() => calculo, [dependencias]) devuelve el valor calculado y solo lo recalcula cuando cambia alguna dependencia.",
          "useCallback(fn, [dependencias]) devuelve la misma función entre renderizados mientras las dependencias no cambien. Es el equivalente de useMemo(() => fn, [dependencias]).",
          "React.memo(Componente) hace que el componente solo se vuelva a renderizar si sus props cambiaron. useCallback es útil justamente para pasarle funciones estables a un hijo memorizado.",
          "Usalos cuando: el cálculo es realmente costoso (filtrar o ordenar miles de elementos), o cuando un valor u función es dependencia de un efecto o se pasa a un componente con React.memo.",
          "No los uses por defecto: memorizar tiene su propio costo y agrega complejidad. Mide primero y optimiza si hay un problema real de rendimiento.",
          "La memoización es una optimización, no una garantía: tu código tiene que funcionar igual aunque se quitara useMemo o useCallback.",
          "Las dependencias importan igual que en useEffect: si olvidas una, vas a trabajar con datos desactualizados.",
          "Si tu proyecto usa el React Compiler, gran parte de esta memoización se aplica automáticamente. Igual conviene entender el concepto.",
        ],
        codeTitle: "useMemo, useCallback y React.memo",
        codeLanguage: "tsx",
        codeSnippet: `"use client";

import { memo, useCallback, useMemo, useState } from "react";

interface Producto {
  id: number;
  nombre: string;
  precio: number;
}

// Componente memorizado: solo se renderiza si cambian sus props
interface FilaProductoProps {
  producto: Producto;
  onEliminar: (id: number) => void;
}

const FilaProducto = memo(function FilaProducto({
  producto,
  onEliminar,
}: FilaProductoProps) {
  console.log("Render de", producto.nombre);
  return (
    <li>
      {producto.nombre} - \${producto.precio}
      <button onClick={() => onEliminar(producto.id)}>Eliminar</button>
    </li>
  );
});

const productosIniciales: Producto[] = [
  { id: 1, nombre: "Teclado", precio: 50 },
  { id: 2, nombre: "Mouse", precio: 25 },
  { id: 3, nombre: "Monitor", precio: 300 },
];

export default function Catalogo() {
  const [productos, setProductos] = useState<Producto[]>(productosIniciales);
  const [busqueda, setBusqueda] = useState("");

  // useMemo: el filtrado solo se repite si cambian productos o busqueda
  const filtrados = useMemo(() => {
    return productos.filter((p) =>
      p.nombre.toLowerCase().includes(busqueda.toLowerCase())
    );
  }, [productos, busqueda]);

  // useMemo: valor derivado
  const total = useMemo(
    () => filtrados.reduce((suma, p) => suma + p.precio, 0),
    [filtrados]
  );

  // useCallback: la función mantiene la misma identidad entre renderizados,
  // así React.memo puede evitar renderizar de nuevo cada fila
  const eliminar = useCallback((id: number) => {
    setProductos((prev) => prev.filter((p) => p.id !== id));
  }, []);

  return (
    <div>
      <input
        value={busqueda}
        onChange={(e) => setBusqueda(e.target.value)}
        placeholder="Buscar producto"
      />
      <p>Total: \${total}</p>
      <ul>
        {filtrados.map((p) => (
          <FilaProducto key={p.id} producto={p} onEliminar={eliminar} />
        ))}
      </ul>
    </div>
  );
}

// CUÁNDO NO HACE FALTA:
// const doble = numero * 2;  // cálculo trivial, no necesita useMemo`,
      },
      {
        id: "ts-l10",
        title: "Reglas de los hooks y custom hooks",
        duration: "9 min",
        summary:
          "Los hooks (useState, useEffect, useMemo y los demás) tienen un par de reglas estrictas que React necesita para saber a qué estado corresponde cada llamada. Además, cuando repites la misma combinación de hooks en varios componentes, puedes extraerla a un custom hook: una función cuyo nombre empieza con use y que reutiliza lógica con estado entre componentes. En esta lección vamos a ver las reglas, cómo crear tus propios hooks y cómo tiparlos con genéricos.",
        keyPoints: [
          "Regla 1: llama a los hooks solo en el nivel superior del componente o de otro hook. Nunca dentro de if, bucles, funciones anidadas ni después de un return condicional.",
          "Regla 2: llama a los hooks solo desde componentes de React o desde custom hooks, nunca desde funciones comunes.",
          "React identifica cada hook por el orden en que se llama en cada renderizado, por eso ese orden tiene que ser siempre el mismo.",
          "Un custom hook es una función cuyo nombre empieza con use y que adentro llama a otros hooks. Permite compartir lógica, no estado: cada componente que lo usa obtiene su propia copia del estado.",
          "Un buen custom hook tiene una única responsabilidad y devuelve solo lo necesario, como un valor, una tupla ([valor, setValor]) o un objeto.",
          "Los genéricos permiten tipar hooks reutilizables: useDebounce<T> funciona para strings, números u objetos y conserva el chequeo de tipos.",
          "En Next.js, un custom hook que usa useState o useEffect solo se puede usar en Client Components.",
          "Activa el plugin eslint-plugin-react-hooks (viene con Next.js): detecta las violaciones de estas reglas automáticamente.",
        ],
        codeTitle: "Reglas de hooks y un custom hook tipado",
        codeLanguage: "tsx",
        codeSnippet: `"use client";

import { useEffect, useState } from "react";

// ===== REGLAS DE LOS HOOKS =====

// MAL: hook dentro de una condición
// function Perfil({ logueado }: { logueado: boolean }) {
//   if (logueado) {
//     const [nombre, setNombre] = useState(""); // el orden cambia entre renders
//   }
// }

// BIEN: hook arriba de todo, la condición va después
// function Perfil({ logueado }: { logueado: boolean }) {
//   const [nombre, setNombre] = useState("");
//   if (!logueado) return null;
//   return <p>{nombre}</p>;
// }

// ===== CUSTOM HOOK: useDebounce (genérico) =====
// Devuelve el valor recién después de que dejó de cambiar durante "espera" ms
export function useDebounce<T>(valor: T, espera: number = 400): T {
  const [debounced, setDebounced] = useState<T>(valor);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(valor), espera);
    return () => clearTimeout(id); // cancela el temporizador anterior
  }, [valor, espera]);

  return debounced;
}

// ===== USO EN UN COMPONENTE =====
export default function Buscador() {
  const [texto, setTexto] = useState("");
  const textoDebounced = useDebounce(texto, 500);

  return (
    <div>
      <input value={texto} onChange={(e) => setTexto(e.target.value)} />
      <p>Buscando: {textoDebounced}</p>
    </div>
  );
}

// Más adelante, en la lección de carga y errores, armamos otro
// custom hook genérico: useFetch<T>.`,
      },
      {
        id: "ts-l11",
        title: "Consumir APIs REST con fetch y async/await",
        duration: "15 min",
        summary:
          "Una API REST es una forma de que dos programas se comuniquen por internet usando HTTP: tu aplicación (el cliente) envía una request a una URL y el servidor devuelve una response, normalmente con datos en JSON. fetch es la función nativa para hacer esas requests y devuelve una Promise, así que con async/await puedes escribir el código de forma lineal. Con TypeScript, además, describes la forma de los datos con una interface. En Next.js puedes hacer el fetch en dos lugares: en un Server Component, directamente con await, o en un Client Component, dentro de un useEffect. En esta lección repasamos lo esencial de REST y vemos las dos formas.",
        keyPoints: [
          "Repaso REST: cada recurso tiene su URL (/usuarios, /usuarios/5) y el verbo indica la acción: GET (leer), POST (crear), PUT (reemplazar), PATCH (modificar parcialmente) y DELETE (eliminar).",
          "Códigos de estado: 2xx éxito (200 OK, 201 Created), 4xx error del cliente (400 datos inválidos, 401 no autenticado, 404 no existe) y 5xx error del servidor (500).",
          "El body casi siempre es JSON. Para enviar datos usa method, headers (Content-Type) y body con JSON.stringify(); para leer la respuesta, response.json().",
          "fetch(url) devuelve una Promise de Response. Hay que llamar a response.json(), que también es asíncrono, para obtener los datos. Con response.ok (códigos 200-299) sabes si salió bien.",
          "response.json() devuelve any por defecto. Al tiparlo con una interface (const datos: Usuario[] = await res.json()) le dices a TypeScript qué esperas, pero no verifica que sea cierto: eso lo vemos en la lección de validación.",
          "Para tipar la respuesta de una función asíncrona se usa Promise<T>: async function obtenerUsuarios(): Promise<Usuario[]>.",
          "En un Server Component la página puede ser async y usar await directamente. No hace falta useState ni useEffect, y la clave de API no viaja al navegador.",
          "En un Client Component no se puede usar await en el cuerpo del componente: se hace el fetch dentro de un useEffect (o con una librería como SWR o TanStack Query) y se guarda el resultado en el estado.",
          "Criterio: datos que se necesitan al cargar la página y que no dependen de la interacción, en el servidor. Datos que dependen de lo que hace el usuario (búsqueda en vivo, filtros), en el cliente.",
          "Next.js permite controlar el caché del fetch en el servidor: cache: 'no-store' pide datos frescos en cada request y next: { revalidate: 60 } los actualiza cada 60 segundos. El comportamiento por defecto cambió entre versiones, así que conviene indicarlo explícitamente.",
        ],
        codeTitle: "fetch en Server Component, Client Component y POST",
        codeLanguage: "tsx",
        codeSnippet: `// Tipo compartido (por ejemplo en types/usuario.ts)
export interface Usuario {
  id: number;
  name: string;
  email: string;
}

// ===== OPCIÓN 1: SERVER COMPONENT (app/usuarios/page.tsx) =====
async function obtenerUsuarios(): Promise<Usuario[]> {
  const respuesta = await fetch("https://jsonplaceholder.typicode.com/users", {
    next: { revalidate: 60 }, // se actualiza como máximo cada 60 segundos
  });
  const datos: Usuario[] = await respuesta.json();
  return datos;
}

export default async function UsuariosPage() {
  const usuarios = await obtenerUsuarios(); // await directo, sin hooks

  return (
    <ul>
      {usuarios.map((u) => (
        <li key={u.id}>
          {u.name} - {u.email}
        </li>
      ))}
    </ul>
  );
}

// ===== OPCIÓN 2: CLIENT COMPONENT (components/UsuariosCliente.tsx) =====
// "use client";
//
// import { useEffect, useState } from "react";
// import type { Usuario } from "@/types/usuario";
//
// export default function UsuariosCliente() {
//   const [usuarios, setUsuarios] = useState<Usuario[]>([]);
//
//   useEffect(() => {
//     // el efecto no puede ser async, así que se define y se llama una función adentro
//     async function cargar() {
//       const respuesta = await fetch("https://jsonplaceholder.typicode.com/users");
//       const datos: Usuario[] = await respuesta.json();
//       setUsuarios(datos);
//     }
//     cargar();
//   }, []);
//
//   return (
//     <ul>
//       {usuarios.map((u) => (
//         <li key={u.id}>{u.name}</li>
//       ))}
//     </ul>
//   );
// }

// ===== ENVIAR DATOS: POST con fetch =====
export async function crearUsuario(): Promise<Usuario> {
  const respuesta = await fetch("https://jsonplaceholder.typicode.com/users", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Deinsa", email: "deinsa@example.com" }),
  });

  console.log(respuesta.status); // 201 (Created)
  console.log(respuesta.ok); // true (códigos 200-299)

  return respuesta.json(); // convierte el body de JSON a objeto
}

// Error común: useEffect(async () => { ... }, [])
// No funciona: un efecto debe devolver una función de limpieza o nada,
// no una Promise. Se define una función async adentro y se la ejecuta.`,
      },
    ],
    practiceTitle: "Mini Proyecto: Gestor de tareas con filtros en Next.js",
    practiceDescription:
      "Construye una app en Next.js con TypeScript que consuma https://jsonplaceholder.typicode.com/todos?_limit=30. La ruta /tareas debe obtener los datos en un Server Component, validarlos con Zod y mostrarlos en un listado interactivo (Client Component) con filtro por estado (todas, completadas, pendientes), búsqueda de texto con debounce y un formulario controlado para agregar tareas nuevas en el estado local. La ruta /tareas/[id] debe mostrar el detalle de una tarea y permitir volver al listado. Incluye loading.tsx y error.tsx para los estados de carga y error.",
    practiceChecklist: [
      "Define una interface (o un tipo inferido con z.infer) para Tarea y tipea las props de todos los componentes.",
      "Valida la respuesta de la API con un esquema Zod dentro de la función que hace el fetch y revise response.ok.",
      "Separe la interfaz en componentes reutilizables (por ejemplo Badge con variantes y una lista genérica) dentro de components/.",
      "Deje el fetch en un Server Component y marque con 'use client' solo el componente que necesita estado y eventos.",
      "Implemente el filtro por estado y la búsqueda con useState, useMemo y un hook useDebounce, y muestre un mensaje cuando no hay resultados.",
      "Cree un formulario controlado que valida el título con Zod (mínimo 3 caracteres) antes de agregar la tarea a la lista.",
      "Agregue la ruta dinámica /tareas/[id] con Link para navegar, y los archivos loading.tsx y error.tsx.",
    ],
    evidencePlaceholder: "Enlace al repositorio o captura de tu mini proyecto en React / Next.js",
    quiz: [
      {
        id: "rn-q1",
        question: "¿Cuándo debes agregar la directiva 'use client' al inicio de un archivo en Next.js App Router?",
        options: [
          "En absolutamente todos los archivos del proyecto.",
          "Cuando el componente utiliza hooks de React (useState, useEffect) o eventos interactivos del navegador.",
          "Únicamente dentro de archivos CSS.",
        ],
        correctIndex: 1,
        explanation: "Los Server Components son el valor por defecto; 'use client' habilita interactividad y hooks en el cliente.",
      },
      {
        id: "rn-q2",
        question: "¿Qué archivo dentro de una carpeta de src/app/ convierte esa ruta en una página accesible por URL?",
        options: ["index.html", "page.tsx", "route.css"],
        correctIndex: 1,
        explanation: "En Next.js App Router, el archivo page.tsx expone públicamente la ruta correspondiente.",
      },
      {
        id: "rn-q3",
        question: "¿Por qué es buena práctica tipar las respuestas de fetch con interfaces TypeScript?",
        options: [
          "Para detectar propiedades inexistentes en tiempo de compilación y tener autocompletado seguro.",
          "Porque sin TypeScript fetch no funciona en el navegador.",
          "Para omitir el manejo de errores HTTP.",
        ],
        correctIndex: 0,
        explanation: "TypeScript valida contratos de datos en desarrollo y reduce errores en producción.",
      },
      {
      id: "rn-q4",
      question: "¿Cuál es la principal diferencia entre interface y type en TypeScript?",
      options: [
        "interface permite describir objetos y extender otras interfaces, mientras que type también permite definir uniones y combinaciones de tipos.",
        "interface solamente sirve para definir variables y type solamente para funciones.",
        "No existe ninguna diferencia: ambos permiten exactamente las mismas operaciones."
      ],
      correctIndex: 0,
      explanation: "Ambos permiten describir estructuras de datos, pero type es más flexible porque también permite definir uniones, intersecciones y otros tipos.",
    },
    {
      id: "rn-q5",
      question: "Situación: estás desarrollando un sistema donde un usuario puede tener un teléfono, pero ese dato no siempre está disponible. ¿Cómo deberías definir esa propiedad en TypeScript?",
      options: [
        "telefono: any;",
        "telefono?: string;",
        "telefono: string | undefined = false;"
      ],
      correctIndex: 1,
      explanation: "El operador ? indica que una propiedad es opcional. TypeScript obliga a contemplar que puede no existir antes de utilizarla.",
    },
    {
      id: "rn-q6",
      question: "¿Por qué se recomienda evitar el uso de any en TypeScript?",
      options: [
        "Porque impide ejecutar funciones asíncronas.",
        "Porque obliga a convertir todos los datos a strings.",
        "Porque desactiva el chequeo de tipos y elimina gran parte de la seguridad que ofrece TypeScript."
      ],
      correctIndex: 2,
      explanation: "El uso de any desactiva el control de tipos para ese valor. Cuando no conocemos el tipo, es preferible utilizar unknown y verificarlo antes de operar con él.",
    },
    {
      id: "rn-q7",
      question: "Situación: creás un componente React que recibe un nombre, un email y una función que se ejecuta cuando el usuario hace click en un botón. ¿Cómo deberías definir sus props?",
      options: [
        "Mediante una interface que defina nombre y email como strings y la función como una propiedad de tipo (email: string) => void.",
        "Mediante una variable global que almacene todos los datos del componente.",
        "Mediante una interface donde todas las propiedades tengan tipo any."
      ],
      correctIndex: 0,
      explanation: "Tipar las props permite validar los datos que recibe el componente, obtener autocompletado y detectar errores durante el desarrollo.",
    },
    {
      id: "rn-q8",
      question: "¿Qué representa la propiedad children en un componente de React?",
      options: [
        "Una propiedad que contiene exclusivamente los eventos del navegador.",
        "El contenido que se coloca dentro de las etiquetas de apertura y cierre del componente.",
        "Una propiedad que permite almacenar automáticamente el estado de los componentes hijos."
      ],
      correctIndex: 1,
      explanation: "children permite recibir contenido anidado. Se suele tipar con React.ReactNode, que acepta elementos, texto, arrays o null.",
    },
    {
      id: "rn-q9",
      question: "Situación: tenés que crear un botón que se utilice en distintas partes de la aplicación. Algunos deben ser primarios, otros secundarios y otros representar acciones peligrosas. ¿Qué enfoque es más adecuado?",
      options: [
        "Crear un componente independiente para cada botón, aunque compartan prácticamente toda su implementación.",
        "Utilizar un único componente reutilizable con una propiedad variante tipada mediante una unión de strings.",
        "Modificar directamente el código HTML de cada página donde se utiliza el botón."
      ],
      correctIndex: 1,
      explanation: "Las variantes mediante uniones de strings permiten controlar las opciones disponibles y mantener un componente reutilizable y consistente.",
    },
    {
      id: "rn-q10",
      question: "¿Cuál es la principal ventaja de utilizar genéricos (<T>) en TypeScript?",
      options: [
        "Permiten crear componentes y funciones reutilizables que trabajan con distintos tipos de datos sin perder el chequeo de tipos.",
        "Permiten evitar la utilización de interfaces y tipos.",
        "Convierten automáticamente cualquier dato recibido en un string."
      ],
      correctIndex: 0,
      explanation: "Los genéricos permiten reutilizar una misma implementación con diferentes tipos de datos, manteniendo la seguridad y el autocompletado de TypeScript.",
    },
    {
      id: "rn-q11",
      question: "Situación: necesitás mostrar una cabecera y un pie de página que se mantengan iguales al navegar entre distintas páginas de tu aplicación Next.js. ¿Qué deberías utilizar?",
      options: [
        "Un archivo CSS independiente para cada página.",
        "Un componente layout.tsx que envuelva las páginas mediante children.",
        "Un archivo page.tsx dentro de cada componente."
      ],
      correctIndex: 1,
      explanation: "Los layouts permiten compartir estructuras entre distintas páginas. En Next.js pueden anidarse y mantienen su estado al navegar entre páginas hermanas.",
    },
    {
      id: "rn-q12",
      question: "¿Para qué sirven los archivos loading.tsx y error.tsx en Next.js App Router?",
      options: [
        "loading.tsx muestra un estado de carga y error.tsx permite gestionar errores de una ruta y ofrecer la posibilidad de reintentar.",
        "loading.tsx configura las variables de entorno y error.tsx define las rutas dinámicas.",
        "Ambos archivos se utilizan exclusivamente para modificar los estilos de una página."
      ],
      correctIndex: 0,
      explanation: "Next.js reconoce estos archivos especiales: loading.tsx funciona como estado de carga y error.tsx captura errores de la ruta y sus componentes hijos.",
    },
    {
      id: "rn-q13",
      question: "Situación: estás desarrollando una página que únicamente obtiene productos de una base de datos y los muestra en pantalla. No necesita interacción del usuario. ¿Qué tipo de componente conviene utilizar en Next.js App Router?",
      options: [
        "Un Client Component, porque todos los componentes deben ejecutarse en el navegador.",
        "Un Server Component, porque permite obtener y mostrar datos directamente desde el servidor.",
        "Un componente que obligatoriamente utilice useEffect para consultar la base de datos."
      ],
      correctIndex: 1,
      explanation: "Los Server Components son el comportamiento predeterminado en App Router. Son adecuados para obtener y mostrar datos sin agregar JavaScript innecesario al navegador.",
    },
    {
      id: "rn-q14",
      question: "¿Qué sucede cuando utilizás useEffect con un array de dependencias vacío ([])?",
      options: [
        "El efecto se ejecuta después de cada renderizado.",
        "El efecto se ejecuta únicamente cuando cambia alguna propiedad del componente.",
        "El efecto se ejecuta al montarse el componente, sin depender de cambios en otras variables."
      ],
      correctIndex: 2,
      explanation: "Un array vacío indica que el efecto no tiene dependencias reactivas. Se ejecuta al montarse el componente y su función de limpieza al desmontarse.",
    },
    {
      id: "rn-q15",
      question: "Situación: creás un useEffect que inicia un setInterval para actualizar un contador cada segundo. ¿Qué deberías hacer para evitar que queden intervalos activos innecesariamente?",
      options: [
        "Devolver una función de limpieza que ejecute clearInterval.",
        "Agregar un segundo useEffect que reinicie toda la aplicación.",
        "Eliminar el array de dependencias para que el intervalo se reinicie constantemente."
      ],
      correctIndex: 0,
      explanation: "La función de limpieza de useEffect permite cancelar el intervalo antes de volver a ejecutar el efecto o cuando el componente se desmonta.",
    },
    {
      id: "rn-q16",
      question: "¿Cuál es la diferencia entre useMemo y useCallback?",
      options: [
        "useMemo memoriza funciones y useCallback memoriza componentes completos.",
        "useMemo memoriza el resultado de un cálculo y useCallback memoriza una función.",
        "Ambos sirven exclusivamente para evitar llamadas innecesarias a una API."
      ],
      correctIndex: 1,
      explanation: "useMemo conserva un valor calculado entre renderizados, mientras que useCallback conserva la identidad de una función mientras sus dependencias no cambien.",
    },
    {
      id: "rn-q17",
      question: "Situación: tenés una lista con miles de productos y cada vez que cambia el texto de búsqueda se vuelve a ejecutar un filtrado costoso. ¿Qué herramienta de React podría ayudar a optimizar este proceso?",
      options: [
        "useMemo, para memorizar el resultado del filtrado mientras sus dependencias no cambien.",
        "useEffect, para ejecutar obligatoriamente todos los cálculos después de cada renderizado.",
        "useState, para evitar que el componente vuelva a renderizarse."
      ],
      correctIndex: 0,
      explanation: "useMemo permite reutilizar el resultado de un cálculo costoso mientras las dependencias se mantengan iguales. Es una optimización que conviene aplicar cuando existe un problema real de rendimiento.",
    },
    {
      id: "rn-q18",
      question: "¿Cuál de las siguientes situaciones viola las reglas de los hooks de React?",
      options: [
        "Llamar a useState directamente dentro de un componente funcional.",
        "Llamar a useEffect dentro de una condición if.",
        "Crear un custom hook cuyo nombre comienza con use."
      ],
      correctIndex: 1,
      explanation: "Los hooks deben llamarse siempre en el nivel superior de un componente o de otro custom hook. No deben utilizarse dentro de condiciones, bucles o funciones anidadas.",
    },
    {
      id: "rn-q19",
      question: "Situación: necesitás crear una función que consulte una API REST para obtener una lista de usuarios. ¿Qué combinación de herramientas resulta adecuada?",
      options: [
        "fetch para realizar la solicitud HTTP y async/await para trabajar con las Promises de forma más sencilla.",
        "useState para realizar directamente solicitudes HTTP y CSS para procesar el JSON.",
        "JSON.stringify para realizar la solicitud y setTimeout para obtener la respuesta."
      ],
      correctIndex: 0,
      explanation: "fetch realiza solicitudes HTTP y devuelve una Promise. async/await permite esperar la respuesta y procesar el JSON de manera más clara.",
    },
    {
      id: "rn-q20",
      question: "Situación: realizás una solicitud fetch a una API y el servidor responde con un código HTTP 404. ¿Qué deberías tener en cuenta?",
      options: [
        "fetch siempre lanza una excepción automáticamente ante cualquier código HTTP de error.",
        "Un código 404 indica que el servidor no existe y que la aplicación debe cerrarse.",
        "Debés verificar response.ok o response.status, porque fetch no rechaza automáticamente la Promise ante respuestas HTTP como 404 o 500."
      ],
      correctIndex: 2,
      explanation: "fetch puede devolver una respuesta HTTP exitosa a nivel de Promise aunque el servidor responda con un error. response.ok permite comprobar si el estado pertenece al rango 200-299."
    },
    ],
    resources: [
      { label: "Documentación oficial de Next.js", url: "https://nextjs.org/docs", type: "Documentación" },
      { label: "Guía oficial de React", url: "https://es.react.dev/learn", type: "Guía" },
    ],
  },
  {
    id: "mod-3-nodejs-express",
    order: 3,
    slug: "nodejs-express",
    technology: "Node.js / Express",
    shortTitle: "Node.js / Express",
    category: "Desarrollo Backend",
    icon: "dns",
    accentColor: "#16A34A",
    estimatedTime: "60 min",
    whatInternLearns: "Servidores, rutas, middlewares, controladores",
    suggestedFormat: "Tutorial + construcción de API propia",
    overview:
      "Aprende a construir APIs REST robustas y mantenibles con Node.js y Express. Conocerás cómo levantar un servidor HTTP, separar rutas de controladores, validar entradas con middlewares y responder con códigos de estado estándar.",
    objectives: [
      "Inicializar y estructurar un servidor Express con separación por capas.",
      "Diseñar rutas RESTful usando los verbos GET, POST, PUT/PATCH y DELETE.",
      "Implementar middlewares para autenticación, registro de logs y manejo centralizado de errores.",
      "Encapsular la lógica de negocio en controladores y servicios desacoplados.",
    ],
    lessons: [
            {
        id: "ex-l1",
        title: "Node.js, npm y tu primer servidor Express",
        duration: "10 min",
        summary:
          "Node.js permite ejecutar JavaScript fuera del navegador, por ejemplo en un servidor. Express es un framework minimalista sobre Node que simplifica crear servidores HTTP: defines rutas, le dices qué responder y él se encarga del resto. npm es el gestor de paquetes con el que instalas Express y cualquier otra librería. En esta lección vamos a inicializar un proyecto, instalar Express y levantar un servidor que responde a dos rutas.",
        keyPoints: [
          "Node.js es el entorno que ejecuta JavaScript en el servidor. Express es una librería que se instala encima, no viene incluida.",
          "npm init -y crea el package.json, el archivo que describe tu proyecto, sus dependencias y sus scripts. npm install express descarga la librería en node_modules/ y la registra en dependencies.",
          "Agrega 'type': 'module' en el package.json para usar import/export (ES Modules) en lugar de require().",
          "Un servidor Express se crea con express(), se le registran rutas (app.get, app.post...) y se pone a escuchar con app.listen(puerto).",
          "Cada ruta recibe dos objetos: req (la request, con lo que envía el cliente) y res (la response, con la que respondes).",
          "Los scripts del package.json estandarizan cómo se ejecuta el proyecto: npm start para producción y npm run dev con node --watch para reiniciar el servidor automáticamente al guardar cambios.",
          "No subas node_modules/ a Git: agrégalo al .gitignore. Cualquiera puede regenerarlo con npm install.",
          "Esta lección usa Express 5, que requiere Node 18 o superior. Verifica tu versión con node --version.",
        ],
        codeTitle: "Inicializar el proyecto y levantar un servidor",
        codeLanguage: "javascript",
        codeSnippet: `// ===== En la terminal =====
// mkdir api-tareas && cd api-tareas
// npm init -y
// npm install express

// ===== package.json (fragmento) =====
// {
//   "type": "module",
//   "scripts": {
//     "start": "node src/server.js",
//     "dev": "node --watch src/server.js"
//   },
//   "dependencies": {
//     "express": "^5.0.0"
//   }
// }

// ===== src/server.js =====
import express from "express";

const app = express();
const PORT = 4000;

// Ruta GET a la raíz: responde con texto plano
app.get("/", (req, res) => {
  res.send("API de tareas funcionando");
});

// Ruta GET que responde con JSON
app.get("/salud", (req, res) => {
  res.json({ estado: "ok" });
});

app.listen(PORT, () => {
  console.log("Servidor escuchando en http://localhost:" + PORT);
});

// Para probarlo:
// npm run dev
// y abre http://localhost:4000/salud en el navegador`,
      },
      {
        id: "ex-l2",
        title: "Estructura del proyecto por capas",
        duration: "10 min",
        summary:
          "Cuando una API crece, meter todo en un solo archivo la vuelve imposible de mantener. La solución es dividir el código en capas, donde cada una tiene una única responsabilidad: las rutas definen las URLs, los controladores traducen entre HTTP y tu aplicación, y los servicios contienen la lógica de negocio. También separamos la configuración de Express (app.js) del arranque del servidor (server.js). En esta lección vamos a ver la estructura de carpetas y el recorrido de una request por las capas.",
        keyPoints: [
          "Capa de rutas (routes/): define qué URL y qué verbo HTTP corresponden a qué controlador. No tiene lógica.",
          "Capa de controladores (controllers/): lee la request (params, query, body), llama al servicio y arma la response con el código de estado. Conoce HTTP.",
          "Capa de servicios (services/): contiene las reglas de negocio y el acceso a los datos. No sabe nada de req ni de res, por eso es reutilizable y fácil de probar.",
          "Middlewares (middlewares/): funciones que se ejecutan antes o después de los controladores (logs, validación, autenticación, errores).",
          "Separa app.js (crea y configura la app Express y la exporta) de server.js (llama a listen). Así puedes importar la app en los tests sin abrir un puerto.",
          "El flujo es: request → middlewares → ruta → controlador → servicio → controlador → response.",
          "La regla de dependencia va en un solo sentido: las rutas conocen a los controladores, los controladores a los servicios y los servicios no conocen a nadie de arriba.",
          "No hay una estructura única correcta. Lo importante es que el equipo la respete y que cada archivo tenga una sola razón para cambiar.",
        ],
        codeTitle: "Estructura de carpetas y separación app / server",
        codeLanguage: "javascript",
        codeSnippet: `// Estructura del proyecto:
// api-tareas/
// ├── src/
// │   ├── app.js                      -> configura Express y lo exporta
// │   ├── server.js                   -> arranca el servidor (listen)
// │   ├── config/
// │   │   └── env.js                  -> variables de entorno
// │   ├── routes/
// │   │   ├── index.js                -> agrupa todas las rutas
// │   │   └── tareas.routes.js
// │   ├── controllers/
// │   │   └── tareas.controller.js
// │   ├── services/
// │   │   └── tareas.service.js
// │   ├── middlewares/
// │   │   ├── logger.js
// │   │   ├── validar.js
// │   │   ├── autenticar.js
// │   │   └── errores.js
// │   └── utils/
// │       └── errors.js               -> clases de error propias
// ├── .env
// ├── .gitignore
// └── package.json

// Flujo de una request:
// GET /api/tareas/5
//   -> middleware logger
//   -> router: tareas.routes.js
//   -> controlador: tareas.controller.js (lee el id de la URL)
//   -> servicio: tareas.service.js (busca la tarea)
//   -> el controlador responde con res.json(...)

// ===== src/app.js =====
import express from "express";

const app = express();

app.use(express.json());

app.get("/salud", (req, res) => {
  res.json({ estado: "ok" });
});

// Más adelante: app.use("/api", routes) y los middlewares de errores

export default app;

// ===== src/server.js =====
import app from "./app.js";

const PORT = 4000;

app.listen(PORT, () => {
  console.log("Servidor escuchando en http://localhost:" + PORT);
});`,
      },
      {
        id: "ex-l3",
        title: "Rutas RESTful y express.Router",
        duration: "12 min",
        summary:
          "REST es un estilo para diseñar APIs donde cada recurso (tareas, usuarios, productos) tiene su propia URL y el verbo HTTP indica la acción. Una buena API se puede adivinar: si sabes que existe /tareas, ya sabes cómo pedir una tarea, crearla o borrarla. En Express, las rutas de cada recurso se agrupan en un express.Router, un mini-servidor que luego se monta bajo un prefijo. En esta lección vamos a ver cómo diseñar las URLs y cómo organizarlas.",
        keyPoints: [
          "Las URLs representan recursos (sustantivos en plural), no acciones: /tareas y /tareas/5, nunca /obtenerTareas ni /borrarTarea.",
          "El verbo define la acción: GET (leer), POST (crear), PUT (reemplazar completo), PATCH (modificar parcialmente) y DELETE (eliminar).",
          "GET y DELETE no llevan body. POST, PUT y PATCH reciben los datos en el body.",
          "PUT reemplaza el recurso entero, por lo que el cliente debe enviar todos los campos. PATCH modifica solo los campos enviados. En la práctica PATCH es lo más habitual para ediciones.",
          "Las rutas se agrupan con express.Router() en un archivo por recurso y se montan con app.use('/api/tareas', router). Dentro del router las rutas son relativas a ese prefijo.",
          "Los segmentos variables se declaran con dos puntos (/:id) y los filtros opcionales van en la query string (/tareas?completada=true).",
          "router.route('/:id') permite encadenar varios verbos sobre la misma URL sin repetirla.",
          "Versionar la API con un prefijo (/api/v1) facilita hacer cambios incompatibles en el futuro sin romper a los clientes existentes.",
        ],
        codeTitle: "Router de tareas con los cinco verbos",
        codeLanguage: "javascript",
        codeSnippet: `// Diseño de la API de tareas:
// GET    /api/tareas          -> lista las tareas (admite ?completada=true)
// GET    /api/tareas/:id      -> trae una tarea
// POST   /api/tareas          -> crea una tarea
// PUT    /api/tareas/:id      -> reemplaza una tarea completa
// PATCH  /api/tareas/:id      -> modifica algunos campos
// DELETE /api/tareas/:id      -> elimina una tarea

// ===== src/routes/tareas.routes.js =====
import { Router } from "express";

const router = Router();

// Por ahora los handlers son simples; en la lección 5 pasan a controladores
router.get("/", (req, res) => {
  res.json({ mensaje: "Listar tareas" });
});

router.post("/", (req, res) => {
  res.status(201).json({ mensaje: "Crear tarea" });
});

// Varias acciones sobre la misma URL con route()
router
  .route("/:id")
  .get((req, res) => res.json({ mensaje: "Obtener tarea " + req.params.id }))
  .put((req, res) => res.json({ mensaje: "Reemplazar tarea " + req.params.id }))
  .patch((req, res) => res.json({ mensaje: "Modificar tarea " + req.params.id }))
  .delete((req, res) => res.status(204).send());

export default router;

// ===== src/routes/index.js =====
import { Router } from "express";
import tareasRoutes from "./tareas.routes.js";

const router = Router();

router.use("/tareas", tareasRoutes);
// router.use("/usuarios", usuariosRoutes);  // futuros recursos

export default router;

// ===== src/app.js (fragmento) =====
// import routes from "./routes/index.js";
// app.use("/api", routes);   // todas las rutas quedan bajo /api`,
      },
      {
        id: "ex-l4",
        title: "Request, Response y códigos de estado",
        duration: "12 min",
        summary:
          "Cada vez que un cliente llama a tu API, Express te entrega un objeto req con todo lo que envió y un objeto res para responderle. Saber de dónde sale cada dato (la URL, la query string o el body) y qué código de estado devolver es lo que distingue una API clara de una confusa. El código de estado es la primera pista que recibe el cliente sobre qué pasó, así que conviene usar los estándar. En esta lección vamos a ver cómo leer la request y cómo responder correctamente.",
        keyPoints: [
          "req.params contiene los segmentos de la URL (/tareas/:id). Siempre llegan como string, así que conviértelos con Number() cuando corresponda.",
          "req.query contiene los parámetros de la query string (?completada=true). También son siempre strings. En Express 5 es de solo lectura: léelo, pero no lo reasignes.",
          "req.body contiene los datos enviados por POST, PUT o PATCH. Solo existe si registraste el middleware express.json(). En Express 5, sin ese middleware o sin body, req.body es undefined.",
          "res.json(datos) envía JSON y configura el header Content-Type. res.status(codigo) fija el código y se encadena: res.status(201).json(datos).",
          "Éxito: 200 OK (lectura o modificación), 201 Created (se creó un recurso), 204 No Content (éxito sin body, típico de DELETE).",
          "Error del cliente: 400 Bad Request (datos inválidos), 401 Unauthorized (falta autenticarse), 403 Forbidden (autenticado pero sin permiso), 404 Not Found (no existe), 409 Conflict (choca con el estado actual, por ejemplo un email repetido).",
          "Error del servidor: 500 Internal Server Error. Indica que falló algo inesperado en tu código, no que el cliente se equivocó.",
          "Mantén un formato de error consistente en toda la API, por ejemplo { error: 'mensaje' }, para que los clientes puedan manejarlo siempre igual.",
        ],
        codeTitle: "Leer la request y responder con el código correcto",
        codeLanguage: "javascript",
        codeSnippet: `import { Router } from "express";

const router = Router();

let tareas = [
  { id: 1, titulo: "Aprender Express", completada: false },
  { id: 2, titulo: "Armar mi primera API", completada: true },
];
let siguienteId = 3;

// GET /api/tareas?completada=true -> usa req.query
router.get("/", (req, res) => {
  const { completada } = req.query; // siempre es string o undefined

  if (completada === undefined) {
    return res.status(200).json(tareas);
  }

  const filtradas = tareas.filter((t) => t.completada === (completada === "true"));
  res.json(filtradas);
});

// GET /api/tareas/:id -> usa req.params
router.get("/:id", (req, res) => {
  const id = Number(req.params.id);
  const tarea = tareas.find((t) => t.id === id);

  if (!tarea) {
    return res.status(404).json({ error: "Tarea no encontrada" });
  }
  res.json(tarea);
});

// POST /api/tareas -> usa req.body (requiere express.json())
router.post("/", (req, res) => {
  const { titulo } = req.body ?? {};

  if (!titulo) {
    return res.status(400).json({ error: "El título es obligatorio" });
  }

  const nueva = { id: siguienteId++, titulo, completada: false };
  tareas.push(nueva);
  res.status(201).json(nueva); // 201: se creó un recurso
});

// DELETE /api/tareas/:id -> 204 sin body
router.delete("/:id", (req, res) => {
  const id = Number(req.params.id);
  const existe = tareas.some((t) => t.id === id);

  if (!existe) {
    return res.status(404).json({ error: "Tarea no encontrada" });
  }

  tareas = tareas.filter((t) => t.id !== id);
  res.status(204).send();
});

export default router;`,
      },
      {
        id: "ex-l5",
        title: "Controladores y servicios desacoplados",
        duration: "12 min",
        summary:
          "En la lección anterior, cada handler mezclaba tres cosas: leer la request, aplicar la lógica y armar la response. Eso funciona al principio, pero cuando la lógica crece se vuelve difícil de probar y de reutilizar. La solución es repartir las responsabilidades: el controlador se ocupa de HTTP y el servicio de la lógica de negocio. El servicio no importa Express, no conoce req ni res, y por eso puede usarse desde una API, un script o un test. En esta lección vamos a refactorizar las tareas en dos capas.",
        keyPoints: [
          "Controlador: lee req.params, req.query y req.body, llama al servicio, y decide el código de estado y el formato de la response. Es la única capa que habla HTTP.",
          "Servicio: recibe datos simples (números, strings, objetos), aplica las reglas de negocio y devuelve resultados. No importa Express ni usa req/res.",
          "Un servicio desacoplado se puede probar llamando a la función directamente, sin levantar un servidor ni simular requests.",
          "El controlador debe ser delgado: si tiene muchos if con reglas del negocio, esa lógica pertenece al servicio.",
          "Con esta separación, cambiar la fuente de datos (de un array en memoria a una base de datos) solo afecta al servicio. Los controladores y las rutas no se tocan.",
          "Para que el servicio informe que algo no existe, por ahora devuelve null o undefined y el controlador lo traduce a un 404. En la lección 9 lo reemplazamos por errores propios.",
          "Con ES Modules, exporta cada función con export y las importas juntas con import * as tareasService.",
          "Las rutas quedan limpias: solo conectan verbo y URL con una función del controlador.",
        ],
        codeTitle: "Servicio, controlador y ruta de tareas",
        codeLanguage: "javascript",
        codeSnippet: `// ===== src/services/tareas.service.js =====
// Lógica de negocio y datos. No importa express: no conoce req ni res.

let tareas = [
  { id: 1, titulo: "Aprender Express", completada: false },
  { id: 2, titulo: "Armar mi primera API", completada: true },
];
let siguienteId = 3;

export function listar({ completada } = {}) {
  if (completada === undefined) return tareas;
  return tareas.filter((t) => t.completada === completada);
}

export function obtenerPorId(id) {
  return tareas.find((t) => t.id === id) ?? null;
}

export function crear({ titulo, completada = false }) {
  const nueva = { id: siguienteId++, titulo, completada };
  tareas.push(nueva);
  return nueva;
}

export function actualizar(id, cambios) {
  const tarea = obtenerPorId(id);
  if (!tarea) return null;
  Object.assign(tarea, cambios);
  return tarea;
}

export function eliminar(id) {
  const existe = tareas.some((t) => t.id === id);
  tareas = tareas.filter((t) => t.id !== id);
  return existe; // true si había algo para borrar
}

// ===== src/controllers/tareas.controller.js =====
// Traduce entre HTTP y el servicio. Es la única capa que usa req y res.
import * as tareasService from "../services/tareas.service.js";

export function listar(req, res) {
  const { completada } = req.query;
  const filtro = completada === undefined ? {} : { completada: completada === "true" };
  res.json(tareasService.listar(filtro));
}

export function obtener(req, res) {
  const tarea = tareasService.obtenerPorId(Number(req.params.id));
  if (!tarea) return res.status(404).json({ error: "Tarea no encontrada" });
  res.json(tarea);
}

export function crear(req, res) {
  const nueva = tareasService.crear(req.body);
  res.status(201).json(nueva);
}

export function actualizar(req, res) {
  const tarea = tareasService.actualizar(Number(req.params.id), req.body);
  if (!tarea) return res.status(404).json({ error: "Tarea no encontrada" });
  res.json(tarea);
}

export function eliminar(req, res) {
  const existia = tareasService.eliminar(Number(req.params.id));
  if (!existia) return res.status(404).json({ error: "Tarea no encontrada" });
  res.status(204).send();
}

// ===== src/routes/tareas.routes.js =====
// Solo conecta verbo + URL con una función del controlador.
import { Router } from "express";
import * as controller from "../controllers/tareas.controller.js";

const router = Router();

router.get("/", controller.listar);
router.get("/:id", controller.obtener);
router.post("/", controller.crear);
router.patch("/:id", controller.actualizar);
router.delete("/:id", controller.eliminar);

export default router;`,
      },
      {
        id: "ex-l6",
        title: "Middlewares: concepto y registro de logs",
        duration: "12 min",
        summary:
          "Un middleware es una función que se ejecuta en el medio del camino entre la request y la response. Recibe req, res y next, y puede leer o modificar la request, cortar el flujo respondiendo ella misma, o pasarle el control al siguiente middleware llamando a next(). Con ellos resolvemos tareas transversales (registrar logs, validar, autenticar, manejar errores) sin repetir código en cada ruta. Ya usaste uno sin saberlo: express.json(). En esta lección vamos a ver cómo funcionan y cómo escribir uno propio para registrar logs.",
        keyPoints: [
          "Un middleware es una función (req, res, next). Si no responde, debe llamar a next(); si no lo hace, la request queda colgada.",
          "Se ejecutan en el orden en que se registran. Por eso express.json() y el logger van antes de las rutas.",
          "Alcance: a nivel de aplicación (app.use(mw)), a nivel de router (router.use(mw)) o en una ruta puntual (router.get('/ruta', mw, controlador)).",
          "Un middleware puede cortar el flujo respondiendo directamente (por ejemplo con un 401). En ese caso no llama a next().",
          "Un middleware puede agregar datos a req (por ejemplo req.usuario) para que los usen los middlewares y controladores siguientes.",
          "Para el log de cada request, escucha el evento 'finish' de res: se dispara cuando la respuesta ya se envió, y ahí conoces el código de estado y el tiempo total.",
          "En proyectos reales se suele usar la librería morgan, que hace esto mismo con formatos listos. Escribir uno propio ayuda a entender cómo funciona.",
          "No registres datos sensibles en los logs: contraseñas, tokens ni el body completo de un login.",
        ],
        codeTitle: "Un middleware de logs y cómo registrarlo",
        codeLanguage: "javascript",
        codeSnippet: `// ===== src/middlewares/logger.js =====
export function logger(req, res, next) {
  const inicio = Date.now();

  // 'finish' se dispara cuando la respuesta ya se envió al cliente
  res.on("finish", () => {
    const ms = Date.now() - inicio;
    console.log(
      new Date().toISOString() + " " +
      req.method + " " +
      req.originalUrl + " -> " +
      res.statusCode + " (" + ms + " ms)"
    );
  });

  next(); // pasa el control al siguiente middleware o ruta
}

// ===== src/app.js =====
import express from "express";
import { logger } from "./middlewares/logger.js";
import routes from "./routes/index.js";

const app = express();

// El orden importa: se ejecutan de arriba hacia abajo
app.use(logger);          // 1. registra todas las requests
app.use(express.json());  // 2. parsea el body JSON
app.use("/api", routes);  // 3. las rutas

export default app;

// Ejemplo de salida en la consola:
// 2026-12-11T15:30:12.345Z GET /api/tareas -> 200 (3 ms)
// 2026-12-11T15:30:15.801Z POST /api/tareas -> 201 (2 ms)

// ===== Middleware a nivel de ruta (solo para algunas rutas) =====
// function soloEnDesarrollo(req, res, next) {
//   if (process.env.NODE_ENV === "production") {
//     return res.status(404).json({ error: "No disponible" }); // corta el flujo
//   }
//   next();
// }
// router.get("/debug", soloEnDesarrollo, controladorDebug);

// ===== Alternativa con librería =====
// npm install morgan
// import morgan from "morgan";
// app.use(morgan("dev"));`,
      },
      {
        id: "ex-l7",
        title: "Validación de entradas con middlewares",
        duration: "12 min",
        summary:
          "Nunca hay que confiar en lo que llega desde afuera: el cliente puede enviar un título vacío, un número donde esperabas un texto o un body que ni siquiera existe. Validar en cada controlador llena el código de if repetidos. La solución es un middleware de validación reutilizable: recibe un esquema, revisa el body y, si es inválido, responde 400 sin llegar nunca al controlador. Usaremos Zod, la misma librería que vimos para validar datos de una API, ahora aplicada del lado del servidor.",
        keyPoints: [
          "Valida en el borde: apenas la request entra a la aplicación. Así el controlador y el servicio pueden asumir que los datos son correctos.",
          "Instala Zod con npm install zod y define un esquema por cada operación: uno para crear y otro (parcial) para modificar.",
          "schema.safeParse(datos) no lanza excepciones: devuelve { success: true, data } o { success: false, error }. error.issues detalla qué campo falló y por qué.",
          "Un middleware factory es una función que recibe un esquema y devuelve el middleware: validar(esquema). Así se reutiliza con cualquier recurso.",
          "Si la validación falla, responde 400 con el detalle y no llames a next(). Si pasa, reemplaza req.body por los datos limpios (data) y llama a next().",
          "Zod descarta por defecto las propiedades que no están en el esquema, lo que evita que alguien envíe campos que no debería (por ejemplo id o rol).",
          "schema.partial() convierte todos los campos en opcionales, ideal para PATCH. Para PUT usa el esquema completo.",
          "Valida también req.params cuando importe (por ejemplo, que id sea un número). Evita reasignar req.query, que en Express 5 es de solo lectura.",
        ],
        codeTitle: "Middleware de validación reutilizable con Zod",
        codeLanguage: "javascript",
        codeSnippet: `// npm install zod

// ===== src/schemas/tareas.schema.js =====
import { z } from "zod";

export const crearTareaSchema = z.object({
  titulo: z.string().min(3, "El título debe tener al menos 3 caracteres"),
  completada: z.boolean().optional(),
});

// PATCH: todos los campos pasan a ser opcionales
export const actualizarTareaSchema = crearTareaSchema.partial();

// ===== src/middlewares/validar.js =====
// Middleware factory: recibe un esquema y devuelve el middleware
export function validar(esquema) {
  return (req, res, next) => {
    const resultado = esquema.safeParse(req.body);

    if (!resultado.success) {
      return res.status(400).json({
        error: "Datos inválidos",
        detalles: resultado.error.issues.map((i) => ({
          campo: i.path.join("."),
          mensaje: i.message,
        })),
      });
    }

    req.body = resultado.data; // datos ya validados y limpios
    next();
  };
}

// ===== src/routes/tareas.routes.js =====
import { Router } from "express";
import * as controller from "../controllers/tareas.controller.js";
import { validar } from "../middlewares/validar.js";
import {
  crearTareaSchema,
  actualizarTareaSchema,
} from "../schemas/tareas.schema.js";

const router = Router();

router.get("/", controller.listar);
router.get("/:id", controller.obtener);
router.post("/", validar(crearTareaSchema), controller.crear);
router.patch("/:id", validar(actualizarTareaSchema), controller.actualizar);
router.delete("/:id", controller.eliminar);

export default router;

// Ejemplo: POST /api/tareas con { "titulo": "ab" } responde 400:
// {
//   "error": "Datos inválidos",
//   "detalles": [
//     { "campo": "titulo", "mensaje": "El título debe tener al menos 3 caracteres" }
//   ]
// }`,
      },
      {
        id: "ex-l8",
        title: "Autenticación con JWT",
        duration: "15 min",
        summary:
          "La autenticación responde a la pregunta 'quién eres'. Una forma muy usada en APIs REST es el JWT (JSON Web Token): el usuario envía sus credenciales una vez a una ruta de login, el servidor verifica la contraseña y le devuelve un token firmado. A partir de ahí, el cliente envía ese token en el header Authorization de cada request y un middleware lo verifica antes de dejar pasar. En esta lección vamos a armar el login y el middleware que protege las rutas.",
        keyPoints: [
          "Las contraseñas nunca se guardan en texto plano: se guardan hasheadas con bcrypt (bcrypt.hash al registrar, bcrypt.compare al hacer login).",
          "Un JWT es un token firmado con una clave secreta del servidor. Contiene datos (por ejemplo el id del usuario) y una fecha de expiración. Cualquiera puede leerlo, pero nadie puede modificarlo sin invalidar la firma.",
          "No guardes información sensible dentro del token (contraseñas, datos personales): su contenido es legible.",
          "El cliente envía el token en el header Authorization con el formato Bearer <token>.",
          "El middleware de autenticación lee el header, verifica el token con jwt.verify y, si es válido, agrega los datos a req.usuario y llama a next(). Si no, responde 401.",
          "Diferencia entre 401 y 403: 401 significa que no estás autenticado (token ausente o inválido). 403 significa que estás autenticado pero no tienes permiso para esa acción.",
          "En el login responde con el mismo mensaje genérico tanto si el usuario no existe como si la contraseña es incorrecta, para no revelar qué emails están registrados.",
          "La clave secreta (JWT_SECRET) vive en una variable de entorno, nunca escrita en el código ni subida a Git.",
        ],
        codeTitle: "Login con JWT y middleware que protege rutas",
        codeLanguage: "javascript",
        codeSnippet: `// npm install jsonwebtoken bcrypt

// ===== src/services/auth.service.js =====
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";

// Usuarios en memoria (luego irán a una base de datos).
// La contraseña se guarda como hash, nunca en texto plano.
// El hash se genera así: await bcrypt.hash("secreto123", 10)
const usuarios = [
  { id: 1, email: "deinsa@example.com", passwordHash: "<hash generado con bcrypt>" },
];

export async function login(email, password) {
  const usuario = usuarios.find((u) => u.email === email);
  if (!usuario) return null;

  const coincide = await bcrypt.compare(password, usuario.passwordHash);
  if (!coincide) return null;

  // sub (subject) es el nombre estándar para el id del usuario
  return jwt.sign({ sub: usuario.id, email: usuario.email }, process.env.JWT_SECRET, {
    expiresIn: "1h",
  });
}

// ===== src/controllers/auth.controller.js =====
import * as authService from "../services/auth.service.js";

export async function login(req, res) {
  const { email, password } = req.body;
  const token = await authService.login(email, password);

  if (!token) {
    // mismo mensaje si falla el email o la contraseña
    return res.status(401).json({ error: "Credenciales inválidas" });
  }
  res.json({ token });
}

// ===== src/middlewares/autenticar.js =====
import jwt from "jsonwebtoken";

export function autenticar(req, res, next) {
  const header = req.headers.authorization; // "Bearer eyJhbGciOi..."

  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Falta el token de autenticación" });
  }

  const token = header.slice("Bearer ".length);

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.usuario = { id: payload.sub, email: payload.email }; // disponible más adelante
    next();
  } catch {
    // token vencido, alterado o malformado
    return res.status(401).json({ error: "Token inválido o vencido" });
  }
}

// ===== src/routes/index.js =====
import { Router } from "express";
import tareasRoutes from "./tareas.routes.js";
import authRoutes from "./auth.routes.js"; // POST /auth/login
import { autenticar } from "../middlewares/autenticar.js";

const router = Router();

router.use("/auth", authRoutes);               // pública
router.use("/tareas", autenticar, tareasRoutes); // protegida: exige token

export default router;

// Uso desde el cliente:
// 1. POST /api/auth/login  con { email, password }  -> { token }
// 2. GET  /api/tareas  con el header  Authorization: Bearer <token>`,
      },
      {
        id: "ex-l9",
        title: "Manejo centralizado de errores",
        duration: "12 min",
        summary:
          "Hasta ahora cada controlador respondía sus propios errores, con el mismo código repetido en muchos lugares. Express permite concentrar todo en un único middleware de errores, que recibe cuatro parámetros (err, req, res, next) y se registra al final. Cualquier parte de la aplicación puede lanzar un error y este middleware lo convierte en una respuesta JSON consistente, con el código de estado adecuado. Además, un error inesperado se registra en el servidor pero nunca expone detalles internos al cliente. En esta lección vamos a armar ese sistema.",
        keyPoints: [
          "Un middleware de errores se reconoce por tener exactamente cuatro parámetros: (err, req, res, next). Aunque no uses next, debes declararlo, o Express no lo tratará como manejador de errores.",
          "Se registra después de todas las rutas y los demás middlewares, porque Express lo busca hacia adelante en la cadena.",
          "Crea una clase propia (AppError) que extienda Error y guarde un código de estado. Los servicios lanzan AppError y el middleware lo traduce a la response.",
          "Los errores inesperados (bugs, caída de la base de datos) llegan al middleware sin ser AppError: se registran con console.error y se responde un 500 genérico, sin mostrar el stack ni el mensaje interno.",
          "Express 5 captura automáticamente las excepciones de los handlers async y las envía al middleware de errores. En Express 4 hay que usar try/catch con next(err) o un wrapper.",
          "Agrega un middleware 404 antes del de errores para las rutas que no existen. Es un middleware común, sin el parámetro err.",
          "Los errores de body-parser (por ejemplo un JSON mal formado) llegan con err.type igual a 'entity.parse.failed': tradúcelos a 400.",
          "Con este esquema los controladores se simplifican: ya no hacen if (!tarea) return res.status(404)..., sino que el servicio lanza el error y listo.",
        ],
        codeTitle: "AppError, middleware de errores y 404",
        codeLanguage: "javascript",
        codeSnippet: `// ===== src/utils/errors.js =====
export class AppError extends Error {
  constructor(mensaje, status = 500) {
    super(mensaje);
    this.name = "AppError";
    this.status = status;
  }
}

export const noEncontrado = (mensaje = "Recurso no encontrado") =>
  new AppError(mensaje, 404);

// ===== src/services/tareas.service.js (ahora lanza errores) =====
import { noEncontrado } from "../utils/errors.js";

let tareas = [{ id: 1, titulo: "Aprender Express", completada: false }];

export function obtenerPorId(id) {
  const tarea = tareas.find((t) => t.id === id);
  if (!tarea) throw noEncontrado("Tarea no encontrada");
  return tarea;
}

// ===== src/controllers/tareas.controller.js (más simple) =====
import * as tareasService from "../services/tareas.service.js";

export function obtener(req, res) {
  // si no existe, el servicio lanza AppError y el error llega al middleware
  const tarea = tareasService.obtenerPorId(Number(req.params.id));
  res.json(tarea);
}

// ===== src/middlewares/errores.js =====
import { AppError } from "../utils/errors.js";

// Rutas que no existen
export function rutaNoEncontrada(req, res) {
  res.status(404).json({
    error: "Ruta no encontrada: " + req.method + " " + req.originalUrl,
  });
}

// Manejador central: DEBE tener 4 parámetros
export function manejarErrores(err, req, res, next) {
  // Errores esperados, lanzados por nosotros
  if (err instanceof AppError) {
    return res.status(err.status).json({ error: err.message });
  }

  // JSON mal formado en el body
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "El body no es un JSON válido" });
  }

  // Errores inesperados: se registran, pero no se exponen detalles
  console.error(err);
  res.status(500).json({ error: "Error interno del servidor" });
}

// ===== src/app.js (el orden es clave) =====
// import { rutaNoEncontrada, manejarErrores } from "./middlewares/errores.js";
//
// app.use(logger);
// app.use(express.json());
// app.use("/api", routes);
//
// app.use(rutaNoEncontrada);   // 1. si ninguna ruta respondió -> 404
// app.use(manejarErrores);     // 2. siempre al final

// En Express 4 un handler async necesitaría try/catch + next(err).
// En Express 5 alcanza con lanzar el error.`,
      },
      {
        id: "ex-l10",
        title: "Configuración y seguridad básica",
        duration: "10 min",
        summary:
          "Una API robusta no solo funciona: se configura sin tocar el código y se protege de los problemas más comunes. Los valores que cambian según el entorno (el puerto, la clave del JWT, la URL de la base de datos) se guardan en variables de entorno, y los secretos nunca se suben a Git. Además, dos librerías pequeñas aportan una base de seguridad con muy poco esfuerzo: helmet agrega headers HTTP de protección y cors controla qué sitios web pueden llamar a tu API desde el navegador. En esta lección vamos a ver cómo armarlo y cómo dejar el proyecto listo para integrarlo con el frontend.",
        keyPoints: [
          "Las variables de entorno viven en un archivo .env que no se sube a Git (agrégalo al .gitignore). Se sube un .env.example con los nombres de las variables y valores de ejemplo, sin secretos.",
          "Desde Node 20.6 puedes cargar el archivo con el flag --env-file=.env, sin instalar dotenv. Luego lees los valores con process.env.NOMBRE. Todos llegan como string.",
          "Centraliza la lectura en un único archivo config/env.js y valídalo con Zod: si falta una variable obligatoria, la app falla al arrancar con un mensaje claro, en lugar de romperse más tarde.",
          "helmet agrega headers de seguridad estándar con una sola línea: app.use(helmet()).",
          "CORS: los navegadores bloquean por defecto las llamadas entre orígenes distintos (por ejemplo, tu frontend en localhost:3000 llamando a la API en localhost:4000). Con cors indicas qué orígenes están permitidos. Evita dejarlo abierto a todos en producción.",
          "Registra helmet y cors al principio de la cadena, antes de las rutas.",
          "Otras buenas prácticas: limitar el tamaño del body con express.json({ limit: '1mb' }), usar rate limiting (express-rate-limit) para frenar abusos y no devolver nunca el stack de un error al cliente.",
          "Antes de dar por terminada la API, pruébala con herramientas como Postman o Thunder Client, y para tests automáticos importa app.js en un test con supertest.",
        ],
        codeTitle: "Variables de entorno validadas, helmet y cors",
        codeLanguage: "javascript",
        codeSnippet: `// npm install helmet cors

// ===== .env (NO se sube a Git) =====
// PORT=4000
// JWT_SECRET=una-clave-larga-y-aleatoria-de-al-menos-32-caracteres
// FRONTEND_URL=http://localhost:3000

// ===== .env.example (SÍ se sube a Git, sin secretos reales) =====
// PORT=4000
// JWT_SECRET=cambia-esto
// FRONTEND_URL=http://localhost:3000

// ===== .gitignore =====
// node_modules/
// .env

// ===== package.json (scripts) =====
// "scripts": {
//   "start": "node --env-file=.env src/server.js",
//   "dev": "node --watch --env-file=.env src/server.js"
// }

// ===== src/config/env.js =====
import { z } from "zod";

const esquema = z.object({
  PORT: z.coerce.number().default(4000), // coerce: de string a number
  JWT_SECRET: z.string().min(16, "JWT_SECRET debe tener al menos 16 caracteres"),
  FRONTEND_URL: z.string().url(),
});

// Si falta algo o es inválido, lanza un error claro al arrancar
export const env = esquema.parse(process.env);

// ===== src/app.js =====
import express from "express";
import helmet from "helmet";
import cors from "cors";
import { env } from "./config/env.js";
import { logger } from "./middlewares/logger.js";
import routes from "./routes/index.js";
import { rutaNoEncontrada, manejarErrores } from "./middlewares/errores.js";

const app = express();

app.use(helmet());                                  // headers de seguridad
app.use(cors({ origin: env.FRONTEND_URL }));        // solo tu frontend
app.use(logger);
app.use(express.json({ limit: "1mb" }));

app.use("/api", routes);

app.use(rutaNoEncontrada);
app.use(manejarErrores);

export default app;

// ===== src/server.js =====
import app from "./app.js";
import { env } from "./config/env.js";

app.listen(env.PORT, () => {
  console.log("API escuchando en http://localhost:" + env.PORT);
});`,
      },
    ],
      practiceTitle: "Reto: API de tareas con autenticación y manejo de errores",
    practiceDescription:
      "Construye una API REST con Node.js y Express para gestionar tareas (en memoria). Organiza el código en rutas, controladores y servicios, y expone GET, POST, PATCH y DELETE sobre /api/tareas. Agrega un middleware de logs, un middleware que valida el body con Zod, un login que devuelva un JWT (POST /api/auth/login) y un middleware que proteja las rutas de tareas. Centraliza los errores con una clase AppError, un middleware 404 y un manejador final. Lee la configuración desde variables de entorno y prueba todos los endpoints con Postman o Thunder Client.",
    practiceChecklist: [
      "Separa el proyecto en routes, controllers, services y middlewares, y divide app.js de server.js.",
      "Implementa GET, POST, PATCH y DELETE bajo /api/tareas, con los códigos 200, 201, 204 y 404 según corresponda.",
      "Valida el body de POST y PATCH con un middleware basado en Zod que responde 400 con el detalle de los errores.",
      "Crea el login con JWT y un middleware que responde 401 si el token falta o es inválido.",
      "Centraliza los errores con AppError, un middleware 404 y un manejador final que no expone detalles internos en los 500.",
      "Guarda el puerto y el JWT_SECRET en variables de entorno, con un .env.example y el .env fuera de Git.",
    ],
    evidencePlaceholder: "Enlace al repositorio de tu API en Express o colección de pruebas",
    quiz: [
      {
        id: "ne-q1",
        question: "¿Qué hace la función next() dentro de un middleware de Express?",
        options: [
          "Detiene el servidor inmediatamente.",
          "Pasa la ejecución al siguiente middleware o controlador de la ruta.",
          "Reinicia la base de datos conectada.",
        ],
        correctIndex: 1,
        explanation: "Sin llamar a next() (o enviar una respuesta con res), la petición quedaría colgada indefinidamente.",
      },
      {
        id: "ne-q2",
        question: "¿Qué código de estado HTTP es el estándar al crear un nuevo recurso exitosamente con POST?",
        options: ["201 Created", "404 Not Found", "500 Internal Server Error"],
        correctIndex: 0,
        explanation: "201 Created indica que la solicitud tuvo éxito y resultó en la creación de un nuevo recurso.",
      },
      {
        id: "ne-q3",
        question: "¿Por qué se separan las rutas de los controladores y servicios?",
        options: [
          "Para hacer el código más modular, testeable y fácil de mantener en equipo.",
          "Porque Express solo permite un endpoint por archivo.",
          "Para evitar usar JSON en las respuestas.",
        ],
        correctIndex: 0,
        explanation: "La separación de responsabilidades evita archivos monolíticos y facilita el mantenimiento.",
      },
            {
        id: "ne-q4",
        question: "¿Cuál es la diferencia entre Node.js y Express?",
        options: [
          "Express es el entorno que ejecuta JavaScript en el servidor y Node.js es una librería que se instala encima.",
          "Node.js es el entorno que ejecuta JavaScript fuera del navegador y Express es un framework que se instala sobre Node para crear servidores HTTP más fácilmente.",
          "Son dos nombres distintos para exactamente la misma herramienta.",
        ],
        correctIndex: 1,
        explanation: "Node.js ejecuta JavaScript en el servidor. Express no viene incluido: se instala con npm y simplifica la creación de rutas, middlewares y respuestas.",
      },
      {
        id: "ne-q5",
        question: "Estás desarrollando tu API y quieres que el servidor se reinicie solo cada vez que guardas un cambio. ¿Qué script conviene definir en el package.json?",
        options: [
          "\"dev\": \"node src/server.js --restart\"",
          "\"dev\": \"npm install --watch\"",
          "\"dev\": \"node --watch src/server.js\"",
        ],
        correctIndex: 2,
        explanation: "El flag --watch de Node vuelve a ejecutar el archivo cada vez que detecta cambios, sin instalar nada extra. Se ejecuta con npm run dev.",
      },
      {
        id: "ne-q6",
        question: "En una API con separación por capas, ¿cuál de estas capas NO debería conocer los objetos req ni res?",
        options: [
          "Los controladores.",
          "Los servicios.",
          "Las rutas.",
        ],
        correctIndex: 1,
        explanation: "El servicio contiene la lógica de negocio y recibe datos simples. Al no depender de HTTP, se puede reutilizar y probar sin levantar un servidor.",
      },
      {
        id: "ne-q7",
        question: "¿Por qué se recomienda separar app.js (configuración de Express) de server.js (donde se llama a listen)?",
        options: [
          "Porque Express no permite llamar a listen en el mismo archivo donde se crea la app.",
          "Para que cada request se procese más rápido.",
          "Para poder importar la app en los tests sin abrir un puerto.",
        ],
        correctIndex: 2,
        explanation: "Al exportar la app desde app.js, un test puede importarla y simular requests sin ocupar un puerto. server.js solo se encarga de arrancar el servidor.",
      },
      {
        id: "ne-q8",
        question: "¿Cuál de estas rutas sigue mejor las convenciones de una API RESTful para eliminar la tarea con id 5?",
        options: [
          "GET /borrarTarea/5",
          "POST /tareas/eliminar?id=5",
          "DELETE /tareas/5",
        ],
        correctIndex: 2,
        explanation: "En REST la URL representa el recurso (sustantivo en plural) y el verbo HTTP indica la acción. DELETE /tareas/5 se entiende sin documentación.",
      },
      {
        id: "ne-q9",
        question: "Un cliente solo quiere marcar una tarea como completada, sin reenviar el título ni los demás campos. ¿Qué verbo conviene usar?",
        options: [
          "PATCH, porque modifica solo los campos enviados.",
          "PUT, porque siempre es el verbo para editar.",
          "POST, porque envía datos en el body.",
        ],
        correctIndex: 0,
        explanation: "PUT reemplaza el recurso completo, por lo que exige todos los campos. PATCH modifica solo los que se envían, ideal para ediciones parciales.",
      },
      {
        id: "ne-q10",
        question: "Un cliente llama a GET /api/tareas?completada=true. ¿Dónde encuentras el valor 'true' dentro del controlador?",
        options: [
          "En req.params.completada, como booleano.",
          "En req.query.completada, como string.",
          "En req.body.completada, como booleano.",
        ],
        correctIndex: 1,
        explanation: "Los parámetros de la query string llegan en req.query y siempre son strings, así que hay que comparar con 'true' o convertirlos.",
      },
      {
        id: "ne-q11",
        question: "Un cliente pide GET /api/tareas/999 y esa tarea no existe. ¿Qué código de estado corresponde?",
        options: [
          "200 OK, con un body vacío.",
          "500 Internal Server Error.",
          "404 Not Found.",
        ],
        correctIndex: 2,
        explanation: "404 indica que el recurso solicitado no existe. Un 500 se reserva para fallos inesperados del servidor, y un 200 daría a entender que todo salió bien.",
      },
      {
        id: "ne-q12",
        question: "Tienes la regla de negocio 'una tarea no puede tener el mismo título que otra ya existente'. ¿En qué capa debería implementarse?",
        options: [
          "En el servicio, porque las reglas de negocio no dependen de HTTP.",
          "En el controlador, porque es el que recibe la request.",
          "En el archivo de rutas, antes de llamar al controlador.",
        ],
        correctIndex: 0,
        explanation: "Los controladores deben ser delgados. Las reglas del negocio van en el servicio, así se reutilizan y se prueban sin simular requests.",
      },
      {
        id: "ne-q13",
        question: "Quieres registrar en consola el método, la URL, el código de estado y el tiempo de cada request. ¿Cómo obtienes el código de estado dentro de un middleware de logs?",
        options: [
          "Leyendo req.statusCode apenas entra la request.",
          "Escuchando el evento 'finish' de res, que se dispara cuando la respuesta ya se envió.",
          "Llamando a next() dos veces seguidas.",
        ],
        correctIndex: 1,
        explanation: "Cuando el middleware se ejecuta, la respuesta todavía no existe. Con res.on('finish') se espera a que se envíe y recién ahí se conocen el status final y la duración total.",
      },
      {
        id: "ne-q14",
        question: "Un cliente envía POST /api/tareas con un título de solo dos caracteres y tu middleware de validación detecta que es inválido. ¿Qué debe hacer ese middleware?",
        options: [
          "Llamar a next() igual y que el controlador decida qué hacer.",
          "Guardar la tarea y avisar después por consola.",
          "Responder 400 con el detalle del error y no llamar a next().",
        ],
        correctIndex: 2,
        explanation: "Validar en el borde permite que el controlador asuma datos correctos. Si son inválidos, se responde 400 y la request nunca llega al controlador.",
      },
      {
        id: "ne-q15",
        question: "Ya tienes un esquema de Zod para crear tareas. ¿Cómo obtienes fácilmente un esquema para PATCH, donde todos los campos son opcionales?",
        options: [
          "Con crearTareaSchema.partial().",
          "Escribiendo un middleware nuevo que ignore la validación.",
          "Usando el mismo esquema, porque PATCH exige todos los campos.",
        ],
        correctIndex: 0,
        explanation: "schema.partial() convierte todos los campos en opcionales, justo lo que necesita PATCH. PUT, en cambio, usa el esquema completo.",
      },
      {
        id: "ne-q16",
        question: "Un usuario inició sesión correctamente, pero intenta borrar una tarea que solo pueden borrar los administradores. ¿Qué código corresponde?",
        options: [
          "403 Forbidden: está autenticado, pero no tiene permiso.",
          "401 Unauthorized: porque no tiene permiso.",
          "404 Not Found: para ocultar que la acción existe.",
        ],
        correctIndex: 0,
        explanation: "401 significa que no estás autenticado (falta el token o es inválido). 403 significa que sabemos quién eres, pero no tienes permiso para esa acción.",
      },
      {
        id: "ne-q17",
        question: "Al armar el JWT de un usuario, ¿qué información NO deberías incluir en su payload?",
        options: [
          "El id del usuario.",
          "La fecha de expiración del token.",
          "La contraseña o datos personales sensibles.",
        ],
        correctIndex: 2,
        explanation: "El contenido de un JWT está firmado pero no cifrado: cualquiera puede leerlo. Solo se incluyen datos mínimos, como el id, y nunca información sensible.",
      },
      {
        id: "ne-q18",
        question: "Escribiste un middleware de errores con la forma function manejarErrores(err, req, res), pero Express nunca lo ejecuta cuando hay un error. ¿Cuál es la causa más probable?",
        options: [
          "Le falta el cuarto parámetro: Express solo reconoce un manejador de errores si declara (err, req, res, next).",
          "Los middlewares de errores no pueden usar res.json().",
          "Debería registrarse antes que las rutas con app.use().",
        ],
        correctIndex: 0,
        explanation: "Express identifica los manejadores de errores por tener exactamente cuatro parámetros, aunque next no se use. Además, deben registrarse después de las rutas.",
      },
      {
        id: "ne-q19",
        question: "Dentro de un servicio ocurre un error inesperado (por ejemplo, un bug que lanza una excepción). ¿Qué debe hacer el middleware de errores centralizado?",
        options: [
          "Responder con el mensaje y el stack del error para ayudar a quien consume la API.",
          "Registrar el error en el servidor y responder un 500 genérico, sin exponer detalles internos.",
          "Responder siempre 400, porque el error vino de una request.",
        ],
        correctIndex: 1,
        explanation: "Los errores inesperados se registran con console.error (o un logger) para investigarlos, pero al cliente solo se le devuelve un mensaje genérico para no filtrar información interna.",
      },
      {
        id: "ne-q20",
        question: "Tu frontend en http://localhost:3000 llama a tu API en http://localhost:4000 y el navegador bloquea la petición por una política de CORS. ¿Qué haces?",
        options: [
          "Desactivar el navegador del usuario para que no aplique CORS.",
          "Cambiar el verbo de la request de GET a POST.",
          "Instalar el middleware cors y permitir únicamente el origen del frontend, por ejemplo cors({ origin: env.FRONTEND_URL }).",
        ],
        correctIndex: 2,
        explanation: "CORS lo aplica el navegador y se resuelve del lado del servidor indicando qué orígenes están permitidos. Conviene no dejarlo abierto a todos los orígenes en producción.",
      },
    ],
    resources: [
      { label: "Documentación oficial de Express", url: "https://expressjs.com/es/", type: "Documentación" },
      { label: "Guía oficial de Node.js", url: "https://nodejs.org/en/learn", type: "Guía" },
    ],
  },
  {
  id: "mod-4-supabase-firebase",
  order: 4,
  slug: "supabase-firebase",
  technology: "Supabase / Firebase",
  shortTitle: "Supabase / Firebase",
  category: "Datos y Seguridad",
  icon: "database",
  accentColor: "#059669",
  estimatedTime: "90 min",
  whatInternLearns: "Base de datos, autenticación, reglas de seguridad (RLS / Firestore rules) con TypeScript",
  suggestedFormat: "Tutorial interactivo + mini proyecto integrador (CRUD con autenticación)",
  overview:
    "Aprende a construir el backend de una aplicación sin montar tu propio servidor, usando Supabase (PostgreSQL) y Firebase (Cloud Firestore). Construirás de forma progresiva un gestor de tareas con autenticación de usuarios, operaciones CRUD tipadas con TypeScript y reglas de seguridad reales que garantizan que cada usuario solo pueda leer y modificar sus propios datos.",
  objectives: [
    "Distinguir el modelo relacional de Supabase (PostgreSQL) del modelo documental de Firebase (Cloud Firestore).",
    "Configurar proyectos, SDKs y variables de entorno sin exponer claves secretas.",
    "Implementar registro, inicio y cierre de sesión, y leer la sesión del usuario autenticado.",
    "Ejecutar operaciones CRUD tipadas con TypeScript en Supabase y en Firebase.",
    "Proteger los datos con Row Level Security (Supabase) o Firestore Security Rules (Firebase) y comprobarlo con pruebas.",
  ],
  lessons: [
    {
      id: "sf-l1",
      title: "Fundamentos de BaaS y TypeScript (Supabase vs. Firebase)",
      duration: "8 min",
      summary:
        "Para que una aplicación guarde datos, identifique usuarios y proteja la información, normalmente hace falta un backend: un servidor, una base de datos y mucho código de seguridad. Un BaaS (Backend-as-a-Service) te entrega todo eso como servicio y lo usas desde tu frontend con un SDK. Supabase y Firebase son dos de las plataformas más usadas. Las dos resuelven el mismo problema, pero con enfoques distintos: Supabase se apoya en una base de datos relacional (PostgreSQL) y Firebase en una base de datos de documentos (Cloud Firestore). En esta lección vamos a ver qué ofrece cada una, cuándo conviene elegir cada una y qué aporta TypeScript.",
      keyPoints: [
        "BaaS (Backend-as-a-Service): plataforma que ofrece base de datos, autenticación, almacenamiento de archivos y funciones listas para usar, sin construir ni mantener tu propio servidor.",
        "Supabase: plataforma de código abierto construida sobre PostgreSQL. Incluye base de datos relacional, Auth, Storage, Realtime y Edge Functions. Se puede usar en la nube o auto-hospedar.",
        "Firebase: plataforma de Google. Incluye Cloud Firestore (base NoSQL de documentos), Authentication, Storage, Cloud Functions y Hosting.",
        "Diferencia clave: en Supabase los datos viven en tablas con filas y columnas, y puedes relacionarlas con claves foráneas y consultarlas con SQL. En Firebase los datos viven en documentos dentro de colecciones, con una estructura más flexible.",
        "En ambas plataformas tu frontend se comunica directamente con la base de datos desde el navegador. Por eso la seguridad NO puede depender solo del frontend: se define en la propia base de datos con RLS (Supabase) o Security Rules (Firebase).",
        "TypeScript aporta tipos para tus modelos de datos, las sesiones de usuario y las respuestas de los SDK. Te avisa de errores mientras programas, pero los tipos solo existen en desarrollo: no reemplazan la validación de datos ni las reglas de seguridad.",
        "Criterio práctico: si tus datos tienen muchas relaciones y necesitas consultas flexibles, Supabase suele encajar mejor. Si tu modelo es simple, jerárquico o necesitas sincronización en tiempo real y soporte móvil muy maduro, Firebase es una excelente opción.",
        "En este módulo construirás el mismo gestor de tareas con ambas plataformas. Elige una para tu proyecto final y usa la otra para comparar.",
      ],
      codeTitle: "Comparativa rápida y un modelo tipado con TypeScript",
      codeLanguage: "ts",
      codeSnippet: `// ===== Comparativa rápida =====
//
//                  Supabase                      Firebase
//  Base de datos   PostgreSQL (relacional)       Cloud Firestore (NoSQL documental)
//  Unidad de dato  Fila en una tabla             Documento en una colección
//  Consultas       SQL / cliente supabase-js     Cliente firebase (query, where...)
//  Relaciones      Claves foráneas y JOIN        Se desnormaliza o se usan referencias
//  Seguridad       Row Level Security (RLS)      Firestore Security Rules
//  Código abierto  Sí                            No
//
// ===== Un modelo tipado con TypeScript =====
// Describe la forma de una tarea. Lo usaremos en todo el módulo.
export interface Tarea {
  id: string;
  titulo: string;
  descripcion?: string;
  completada: boolean;
  creadaEn: string; // fecha en formato ISO
}

// Los tipos ayudan en desarrollo: el editor te avisa de este error
const tarea: Tarea = {
  id: "1",
  titulo: "Aprender RLS",
  completada: "no", // Error: 'string' no es asignable a 'boolean'
  creadaEn: new Date().toISOString(),
};

// Pero ojo: los tipos NO existen en producción.
// Un cliente externo puede enviar cualquier cosa directamente a la base de datos.
// Por eso hacen falta también validación y reglas de seguridad.`,
    },
    {
      id: "sf-l2",
      title: "Modelos de datos: SQL relacional vs. NoSQL documental",
      duration: "10 min",
      summary:
        "Antes de escribir código hay que decidir cómo se guardan los datos. En un modelo relacional (PostgreSQL) defines tablas con columnas fijas y cada fila representa un registro. En un modelo documental (Cloud Firestore) guardas documentos con campos flexibles dentro de colecciones. No hay uno mejor que otro: cambian la forma de modelar, de consultar y de aplicar la seguridad. En esta lección vamos a modelar la misma tarea en ambos mundos para que veas las diferencias.",
      keyPoints: [
        "Modelo relacional: una tabla tiene columnas con tipo definido (uuid, text, boolean, timestamptz). Cada fila es un registro. Una clave primaria (PRIMARY KEY) identifica cada fila y una clave foránea (REFERENCES) la relaciona con otra tabla.",
        "En Supabase, los usuarios autenticados viven en la tabla auth.users. Tu tabla de tareas guarda una columna user_id que apunta al id del usuario dueño de la tarea.",
        "Modelo documental: una colección es un contenedor de documentos organizados jerárquicamente (por ejemplo, la colección tareas). Cada documento tiene un docId y campos. Un documento puede tener subcolecciones.",
        "En Firestore no hay esquema fijo: dos documentos de la misma colección pueden tener campos distintos. Eso da flexibilidad, pero te obliga a ser disciplinado y a validar la estructura (con reglas y con código).",
        "Firestore no tiene JOIN. Si necesitas datos de dos entidades, guardas una copia de lo que necesitas dentro del documento (desnormalización) o haces dos consultas.",
        "Vincula siempre cada registro con su dueño: user_id en Supabase y ownerId en Firebase. Esa propiedad es la base de toda la seguridad por usuario.",
        "Convención útil: en SQL se acostumbra usar snake_case (user_id, creada_en) y en Firestore camelCase (ownerId, creadaEn). Lo importante es que el equipo sea consistente.",
        "Las consultas de Firestore deben filtrar sobre una colección y algunas combinaciones requieren un índice compuesto. Si falta, el error en la consola incluye un enlace para crearlo con un clic.",
      ],
      codeTitle: "La misma tarea en PostgreSQL y en Firestore",
      codeLanguage: "sql",
      codeSnippet: `-- ===== SUPABASE: tabla relacional (SQL Editor de Supabase) =====
create table public.tareas (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid()
              references auth.users (id) on delete cascade,
  titulo      text not null check (char_length(titulo) >= 3),
  descripcion text,
  completada  boolean not null default false,
  creada_en   timestamptz not null default now()
);

-- Una fila de ejemplo:
-- id: 7c1a...  | user_id: 3f9b... | titulo: Estudiar RLS | completada: false

-- ===== FIREBASE: colección "tareas" en Cloud Firestore =====
-- Cada documento tiene un docId automático y estos campos (formato JSON):
--
-- tareas/ (colección)
--   └── aB3xK9... (documento)
--         {
--           "ownerId": "uid-del-usuario-autenticado",
--           "titulo": "Estudiar Security Rules",
--           "descripcion": "Repasar request.auth",
--           "completada": false,
--           "creadaEn": <Timestamp del servidor>
--         }
--
-- Una subcolección sería: tareas/aB3xK9.../comentarios/{comentarioId}`,
    },
    {
      id: "sf-l3",
      title: "Configuración de proyectos, SDKs y variables de entorno",
      duration: "10 min",
      summary:
        "Para conectar tu aplicación con Supabase o Firebase necesitas tres cosas: un proyecto creado en la plataforma, el SDK instalado en tu código y las credenciales guardadas como variables de entorno. Lo más importante es distinguir qué claves pueden estar en el navegador y cuáles son secretas y jamás deben salir del servidor. En esta lección vamos a configurar ambos proyectos de práctica en un entorno de pruebas (staging), nunca en producción.",
      keyPoints: [
        "Durante el onboarding trabaja siempre con proyectos de prueba o staging, nunca con datos de producción.",
        "Supabase: crea un proyecto desde el Dashboard. Para el cliente del navegador usa la URL del proyecto y la clave publishable (sb_publishable_...), que tiene privilegios bajos y está pensada para estar en el frontend.",
        "Supabase también tiene una clave secret (sb_secret_...) con acceso total que ignora las políticas RLS. Solo se usa en servidores que controlas y jamás con prefijo NEXT_PUBLIC_ ni dentro del código del cliente. Los proyectos más antiguos usan los nombres anon (equivale a publishable) y service_role (equivale a secret), que están siendo reemplazados por las nuevas claves.",
        "Firebase: crea un proyecto en la consola, registra una app web y copia el objeto de configuración (firebaseConfig). Esos valores NO son secretos: identifican tu proyecto, y lo que protege tus datos son las Security Rules.",
        "En Next.js, solo las variables con prefijo NEXT_PUBLIC_ llegan al navegador. Todo lo que no tenga ese prefijo se queda en el servidor.",
        "Guarda las variables en .env.local, agrega ese archivo al .gitignore y sube un .env.example con los nombres de las variables y valores de ejemplo, sin secretos reales.",
        "Crea el cliente una sola vez en un archivo (por ejemplo lib/supabase.ts) y reutilízalo en toda la aplicación, en vez de crear uno nuevo en cada componente.",
        "Con la CLI de Supabase puedes generar los tipos de TypeScript a partir de tu esquema real (supabase gen types typescript) y pasarlos al cliente con createClient<Database>, para que cada consulta quede tipada.",
      ],
      codeTitle: "Instalación, variables de entorno y clientes tipados",
      codeLanguage: "ts",
      codeSnippet: `// ===== En la terminal =====
// npm install @supabase/supabase-js
// npm install firebase
//
// Generar los tipos de Supabase a partir de tu esquema (requiere la CLI de Supabase):
// npx supabase gen types typescript --project-id TU_PROJECT_REF > types/database.ts

// ===== .env.local (NO se sube a Git) =====
// NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
// NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxxxxxxx
//
// NEXT_PUBLIC_FIREBASE_API_KEY=xxxxxxxx
// NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=tu-proyecto.firebaseapp.com
// NEXT_PUBLIC_FIREBASE_PROJECT_ID=tu-proyecto
// NEXT_PUBLIC_FIREBASE_APP_ID=xxxxxxxx
//
// # Solo servidor (sin NEXT_PUBLIC_). Úsala únicamente en código de servidor.
// SUPABASE_SECRET_KEY=sb_secret_xxxxxxxx

// ===== .gitignore =====
// .env.local

// ===== lib/supabase.ts =====
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

export const supabase = createClient<Database>(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
);

// Tipo cómodo para una fila de la tabla tareas
export type Tarea = Database["public"]["Tables"]["tareas"]["Row"];

// ===== lib/firebase.ts =====
import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

// getApps evita inicializar la app dos veces (útil con el modo desarrollo de Next.js)
const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);`,
    },
    {
      id: "sf-l4",
      title: "Autenticación de usuarios: registro, sesión y tokens",
      duration: "12 min",
      summary:
        "La autenticación responde a la pregunta quién es el usuario. Tanto Supabase Auth como Firebase Authentication se encargan de lo delicado (guardar contraseñas de forma segura, emitir tokens, renovarlos) para que no tengas que construir criptografía desde cero. Cuando un usuario inicia sesión recibe un token firmado (un JWT en Supabase, un ID token en Firebase) que el SDK adjunta automáticamente a cada petición. La base de datos usa ese token para saber quién llama, y esa es la pieza que hace posibles las reglas de seguridad. En esta lección vamos a registrar usuarios, iniciar y cerrar sesión, y leer la sesión actual.",
      keyPoints: [
        "Flujo completo: registro (crear la cuenta), inicio de sesión (obtener un token), uso de la sesión (el SDK envía el token en cada petición) y cierre de sesión (descartar el token).",
        "Supabase: signUp, signInWithPassword y signOut están en supabase.auth. Cada una devuelve un objeto con data y error: revisa siempre error antes de usar data.",
        "Firebase: createUserWithEmailAndPassword, signInWithEmailAndPassword y signOut reciben el objeto auth como primer argumento y lanzan una excepción si algo falla, por eso se usan con try/catch.",
        "Para leer quién está conectado en Supabase usa getUser(), que valida el token contra el servidor. Para reaccionar a cambios (login, logout) usa onAuthStateChange. En Firebase, onAuthStateChanged cumple esa función.",
        "Ambos SDK guardan la sesión y renuevan el token automáticamente. No tienes que gestionar manualmente la expiración.",
        "El identificador del usuario es el dato clave: user.id (UUID) en Supabase y user.uid en Firebase. Es el valor que guardarás como user_id u ownerId en cada registro.",
        "En una aplicación Next.js con renderizado en servidor, Supabase ofrece el paquete @supabase/ssr para manejar la sesión con cookies. En las páginas protegidas valida la sesión en el servidor y no solo en el navegador.",
        "Nunca guardes contraseñas por tu cuenta ni las registres en la consola. Y no muestres mensajes que revelen si un email existe o no.",
      ],
      codeTitle: "Registro, inicio de sesión y sesión actual en ambas plataformas",
      codeLanguage: "ts",
      codeSnippet: `// ===== SUPABASE (lib/auth-supabase.ts) =====
import { supabase } from "@/lib/supabase";

export async function registrar(email: string, password: string) {
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) throw new Error(error.message);
  return data.user;
}

export async function iniciarSesion(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw new Error("Credenciales inválidas");
  return data.session;
}

export async function cerrarSesion() {
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error(error.message);
}

// getUser valida el token con el servidor de Supabase
export async function usuarioActual() {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return data.user; // data.user.id es el UUID que usarás como user_id
}

// Escuchar cambios de sesión (login, logout, token renovado)
// const { data: suscripcion } = supabase.auth.onAuthStateChange((evento, sesion) => {
//   console.log(evento, sesion?.user.id);
// });
// suscripcion.subscription.unsubscribe(); // para dejar de escuchar

// ===== FIREBASE (lib/auth-firebase.ts) =====
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  type User,
} from "firebase/auth";
import { auth } from "@/lib/firebase";

export async function registrarFirebase(email: string, password: string): Promise<User> {
  const credencial = await createUserWithEmailAndPassword(auth, email, password);
  return credencial.user;
}

export async function iniciarSesionFirebase(email: string, password: string): Promise<User> {
  try {
    const credencial = await signInWithEmailAndPassword(auth, email, password);
    return credencial.user; // credencial.user.uid es el id que usarás como ownerId
  } catch {
    throw new Error("Credenciales inválidas");
  }
}

export const cerrarSesionFirebase = () => signOut(auth);

// Escuchar quién está conectado
export function escucharSesion(callback: (user: User | null) => void) {
  return onAuthStateChanged(auth, callback); // devuelve la función para cancelar
}`,
    },
    {
      id: "sf-l5",
      title: "Operaciones CRUD en Supabase",
      duration: "10 min",
      summary:
        "CRUD es la sigla de Create, Read, Update y Delete: las cuatro operaciones básicas sobre cualquier dato. El cliente de Supabase las expone con métodos encadenables que se parecen a SQL: from() elige la tabla, select() lee, insert() crea, update() modifica y delete() elimina. Cada consulta devuelve un objeto con data y error, y siempre hay que revisar el error. En esta lección vamos a escribir las cinco operaciones de nuestro gestor de tareas, tipadas con TypeScript.",
      keyPoints: [
        "Read: from('tareas').select() trae filas. Elige solo las columnas que necesitas, por ejemplo select('id, titulo, completada'), en lugar de pedir todo.",
        "Para filtrar usa métodos como eq('columna', valor). Para ordenar, order('creada_en', { ascending: false }).",
        "Para leer un solo registro por su identificador, filtra con eq('id', id) y termina con single(). Si no hay exactamente una fila, single() devuelve un error.",
        "Create: insert({ ... }) crea una fila. Encadena .select().single() para recibir de vuelta la fila creada, con su id y valores por defecto.",
        "Update: update({ ... }).eq('id', id) modifica solo los campos enviados (edición parcial). Siempre incluye un filtro: sin él, intentarías modificar todas las filas.",
        "Delete: delete().eq('id', id). Igual que en update, nunca lo uses sin filtro.",
        "Siempre revisa error. Si es distinto de null, algo falló (permisos, datos inválidos, red) y data no es confiable.",
        "Asocia cada registro al usuario autenticado enviando su id en user_id. Con RLS activa, la base de datos rechazará cualquier intento de usar el id de otro usuario.",
      ],
      codeTitle: "CRUD completo de tareas con supabase-js",
      codeLanguage: "ts",
      codeSnippet: `import { supabase, type Tarea } from "@/lib/supabase";

// ===== READ: todas las tareas del usuario autenticado =====
// Con RLS activa, la base de datos ya devuelve solo las filas propias
export async function listarTareas(): Promise<Tarea[]> {
  const { data, error } = await supabase
    .from("tareas")
    .select("id, user_id, titulo, descripcion, completada, creada_en")
    .order("creada_en", { ascending: false });

  if (error) throw new Error(error.message);
  return data;
}

// ===== READ: una tarea por su id =====
export async function obtenerTarea(id: string): Promise<Tarea> {
  const { data, error } = await supabase
    .from("tareas")
    .select("*")
    .eq("id", id)
    .single(); // error si no existe exactamente una fila

  if (error) throw new Error("Tarea no encontrada");
  return data;
}

// ===== CREATE: nueva tarea asociada al usuario =====
export async function crearTarea(titulo: string, descripcion?: string): Promise<Tarea> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Debes iniciar sesión");

  const { data, error } = await supabase
    .from("tareas")
    .insert({ titulo, descripcion, user_id: user.id })
    .select() // devuelve la fila creada
    .single();

  if (error) throw new Error(error.message);
  return data;
}

// ===== UPDATE: edición parcial =====
export async function actualizarTarea(
  id: string,
  cambios: { titulo?: string; descripcion?: string; completada?: boolean }
): Promise<Tarea> {
  const { data, error } = await supabase
    .from("tareas")
    .update(cambios)
    .eq("id", id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

// ===== DELETE =====
export async function eliminarTarea(id: string): Promise<void> {
  const { error } = await supabase.from("tareas").delete().eq("id", id);
  if (error) throw new Error(error.message);
}`,
    },
    {
      id: "sf-l6",
      title: "Operaciones CRUD en Firebase (Cloud Firestore)",
      duration: "10 min",
      summary:
        "Firestore ofrece las mismas cuatro operaciones, pero con un estilo distinto: en lugar de encadenar métodos sobre una tabla, usas funciones sueltas a las que les pasas una referencia. collection() apunta a una colección, doc() apunta a un documento concreto, y sobre esas referencias ejecutas getDocs(), getDoc(), addDoc(), updateDoc() y deleteDoc(). Un detalle importante: en Firestore, las reglas de seguridad no filtran los resultados por ti. Tus consultas deben pedir solo los documentos permitidos, o serán rechazadas por completo. En esta lección vamos a escribir el mismo CRUD de tareas con Firestore.",
      keyPoints: [
        "collection(db, 'tareas') es una referencia a la colección. doc(db, 'tareas', id) es una referencia a un documento concreto.",
        "Read (todos): getDocs(query(...)) trae los documentos de una consulta. Cada resultado es un snapshot: usa doc.id para el identificador y doc.data() para los campos.",
        "Para filtrar, arma la consulta con query(collection(...), where('ownerId', '==', uid), orderBy('creadaEn', 'desc')). Combinar where y orderBy sobre campos distintos requiere un índice compuesto.",
        "Read (uno): getDoc(doc(db, 'tareas', id)). Comprueba snap.exists() antes de usar los datos, porque un documento inexistente no lanza error.",
        "Create: addDoc(collection(db, 'tareas'), { ... }) genera un docId automático. Usa serverTimestamp() para que la fecha la ponga el servidor y no el reloj del cliente.",
        "Update: updateDoc(doc(...), { campo: valor }) modifica solo los campos indicados. Delete: deleteDoc(doc(...)).",
        "Las reglas NO son filtros: si tus reglas solo permiten leer documentos donde ownerId es el del usuario, la consulta debe incluir where('ownerId', '==', uid). Si pides toda la colección, Firestore rechaza la consulta completa con permission-denied.",
        "Guarda siempre ownerId con el uid del usuario autenticado al crear. Es el campo que las reglas usarán para decidir el acceso.",
      ],
      codeTitle: "CRUD completo de tareas con Cloud Firestore",
      codeLanguage: "ts",
      codeSnippet: `import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
  type Timestamp,
} from "firebase/firestore";
import { auth, db } from "@/lib/firebase";

export interface TareaDoc {
  id: string;
  ownerId: string;
  titulo: string;
  descripcion?: string;
  completada: boolean;
  creadaEn: Timestamp | null;
}

const tareasRef = collection(db, "tareas");

// ===== READ: todas las tareas del usuario autenticado =====
// La consulta DEBE filtrar por ownerId para cumplir las reglas de seguridad
export async function listarTareas(uid: string): Promise<TareaDoc[]> {
  const q = query(tareasRef, where("ownerId", "==", uid), orderBy("creadaEn", "desc"));
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TareaDoc, "id">) }));
}

// ===== READ: una tarea por su docId =====
export async function obtenerTarea(id: string): Promise<TareaDoc> {
  const snap = await getDoc(doc(db, "tareas", id));
  if (!snap.exists()) throw new Error("Tarea no encontrada");
  return { id: snap.id, ...(snap.data() as Omit<TareaDoc, "id">) };
}

// ===== CREATE: nueva tarea asociada al usuario =====
export async function crearTarea(titulo: string, descripcion?: string): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error("Debes iniciar sesión");

  const ref = await addDoc(tareasRef, {
    ownerId: user.uid,
    titulo,
    descripcion: descripcion ?? "",
    completada: false,
    creadaEn: serverTimestamp(), // fecha del servidor
  });
  return ref.id; // docId generado
}

// ===== UPDATE: edición parcial =====
export async function actualizarTarea(
  id: string,
  cambios: { titulo?: string; descripcion?: string; completada?: boolean }
): Promise<void> {
  await updateDoc(doc(db, "tareas", id), cambios);
}

// ===== DELETE =====
export async function eliminarTarea(id: string): Promise<void> {
  await deleteDoc(doc(db, "tareas", id));
}`,
    },
    {
      id: "sf-l7",
      title: "Reglas de seguridad en Supabase: Row Level Security (RLS)",
      duration: "10 min",
      summary:
        "Como tu frontend habla directo con la base de datos, cualquiera podría abrir las herramientas del navegador y enviar consultas por su cuenta. La defensa real está en la propia base de datos. Row Level Security (RLS) es una función de PostgreSQL que decide, fila por fila, qué puede leer o modificar cada usuario según una política (policy) que tú escribes. Con la autenticación activa, la función auth.uid() devuelve el id del usuario que hace la petición, y la política compara ese id con la columna user_id de cada fila. En esta lección vamos a proteger la tabla de tareas para que cada usuario solo vea y edite las suyas.",
      keyPoints: [
        "Se activa por tabla con ALTER TABLE ... ENABLE ROW LEVEL SECURITY. Si la activas y no creas ninguna política, el acceso a través de la API queda bloqueado por defecto hasta que definas reglas.",
        "Las tablas del esquema public expuestas por la API deben tener RLS activa. Una tabla con datos de usuario sin RLS es un riesgo de seguridad.",
        "auth.uid() devuelve el UUID del usuario autenticado que hace la petición. Si no hay sesión, devuelve null.",
        "Una política se define por operación: FOR SELECT (leer), FOR INSERT (crear), FOR UPDATE (modificar) y FOR DELETE (eliminar). Con TO authenticated la limitas a usuarios con sesión iniciada.",
        "USING filtra las filas existentes: define qué filas puede ver, modificar o borrar el usuario. WITH CHECK valida las filas nuevas o el resultado final: define qué datos puede escribir.",
        "INSERT solo admite WITH CHECK (no hay fila previa). SELECT y DELETE solo admiten USING. UPDATE usa ambas: USING para elegir qué fila puede tocar y WITH CHECK para evitar que cambie el dueño a otro usuario.",
        "Escribir (select auth.uid()) en lugar de auth.uid() directamente es una recomendación de rendimiento: PostgreSQL calcula el valor una sola vez por consulta.",
        "Si una política no coincide con ninguna fila, SELECT, UPDATE y DELETE devuelven resultados vacíos sin error. Si un INSERT viola WITH CHECK, sí falla con un error de permisos. Ten presente esa diferencia al depurar.",
        "La clave secret (o la legacy service_role) ignora todas las políticas RLS. Úsala solo en servidores de confianza y nunca en el navegador.",
      ],
      codeTitle: "Políticas RLS para aislar los datos de cada usuario",
      codeLanguage: "sql",
      codeSnippet: `-- 1. Activar RLS en la tabla
alter table public.tareas enable row level security;

-- 2. LEER: cada usuario ve solo sus propias tareas
create policy "tareas_select_propias"
on public.tareas
for select
to authenticated
using ( (select auth.uid()) = user_id );

-- 3. CREAR: solo puede insertar filas a su nombre
create policy "tareas_insert_propias"
on public.tareas
for insert
to authenticated
with check ( (select auth.uid()) = user_id );

-- 4. ACTUALIZAR: solo sus filas (USING) y no puede cambiar el dueño (WITH CHECK)
create policy "tareas_update_propias"
on public.tareas
for update
to authenticated
using ( (select auth.uid()) = user_id )
with check ( (select auth.uid()) = user_id );

-- 5. ELIMINAR: solo sus filas
create policy "tareas_delete_propias"
on public.tareas
for delete
to authenticated
using ( (select auth.uid()) = user_id );

-- Resultado:
--  * Un usuario anónimo no puede leer ni escribir nada.
--  * Ana no puede ver, modificar ni borrar las tareas de Beto.
--  * Ana no puede crear una tarea poniendo el user_id de Beto.`,
    },
    {
      id: "sf-l8",
      title: "Reglas de seguridad en Firebase: Firestore Security Rules",
      duration: "10 min",
      summary:
        "Firestore resuelve el mismo problema con un lenguaje propio de reglas que se guarda en el archivo firestore.rules y se despliega junto al proyecto. Cada regla indica sobre qué documentos aplica (match) y qué operaciones permite (allow) bajo qué condición. Dentro de las condiciones tienes tres objetos clave: request.auth (quién hace la petición), resource.data (cómo está el documento ahora en la base) y request.resource.data (cómo quedaría después de la escritura). En esta lección vamos a escribir reglas equivalentes a las políticas RLS que vimos en Supabase.",
      keyPoints: [
        "request.auth representa al usuario autenticado. Si no hay sesión, es null. request.auth.uid es su identificador.",
        "resource.data son los datos actuales del documento que ya está almacenado. Se usa para decidir si puedes leer, modificar o borrar algo que ya existe.",
        "request.resource.data es el estado propuesto del documento en una escritura (create o update). Se usa para validar lo que se está intentando guardar.",
        "Las operaciones se separan en read (get y list) y write (create, update y delete). Es más seguro permitir cada una por separado, con condiciones específicas.",
        "La regla allow read, write: if request.auth != null solo exige haber iniciado sesión: cualquier usuario autenticado vería y modificaría los datos de todos. No es suficiente para datos de usuario.",
        "La regla allow read, write: if true deja la base completamente abierta a cualquier persona con acceso a tu proyecto. Jamás debe llegar a producción.",
        "Aislamiento por usuario: compara resource.data.ownerId con request.auth.uid para leer, actualizar y borrar; y request.resource.data.ownerId con request.auth.uid para crear.",
        "Las reglas no son filtros: una consulta que pide documentos que las reglas no permiten se rechaza completa. Por eso el CRUD de la lección anterior filtra con where('ownerId', '==', uid).",
        "Valida también la estructura en las reglas (tipo y longitud del título), porque un cliente malicioso puede saltarse la validación de tu aplicación.",
        "Las reglas se despliegan con la CLI (firebase deploy --only firestore:rules) o se editan desde la consola. Pruébalas siempre antes con el emulador.",
      ],
      codeTitle: "firestore.rules: aislamiento por usuario y validación",
      codeLanguage: "text",
      codeSnippet: `rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {

    // Funciones reutilizables
    function estaAutenticado() {
      return request.auth != null;
    }

    function esDuenio() {
      return estaAutenticado() && resource.data.ownerId == request.auth.uid;
    }

    function datosValidos() {
      return request.resource.data.titulo is string
          && request.resource.data.titulo.size() >= 3
          && request.resource.data.titulo.size() <= 120
          && request.resource.data.completada is bool;
    }

    match /tareas/{tareaId} {

      // LEER: solo el dueño del documento
      allow read: if esDuenio();

      // CREAR: el ownerId del nuevo documento debe ser el usuario autenticado
      allow create: if estaAutenticado()
                    && request.resource.data.ownerId == request.auth.uid
                    && datosValidos();

      // ACTUALIZAR: solo el dueño, y no puede cambiar el ownerId
      allow update: if esDuenio()
                    && request.resource.data.ownerId == resource.data.ownerId
                    && datosValidos();

      // ELIMINAR: solo el dueño
      allow delete: if esDuenio();
    }

    // Todo lo demás queda bloqueado por defecto (no hay ninguna regla que lo permita)
  }
}

// ===== NUNCA dejes esto en producción =====
// match /{document=**} {
//   allow read, write: if true;     // cualquiera puede leer y modificar todo
// }

// Comparación con Supabase:
//   auth.uid()                 <->  request.auth.uid
//   USING (user_id = auth.uid) <->  resource.data.ownerId == request.auth.uid
//   WITH CHECK (...)           <->  request.resource.data.ownerId == request.auth.uid`,
    },
    {
      id: "sf-l9",
      title: "Validación de datos, manejo de errores y pruebas",
      duration: "12 min",
      summary:
        "Con autenticación y reglas de seguridad ya tienes una base sólida, pero faltan tres hábitos para una aplicación confiable. Primero, validar la estructura y los tipos de los datos antes de enviarlos, tal como hacías con Zod en los módulos anteriores. Segundo, manejar los errores del SDK para mostrar mensajes claros al usuario. Tercero, probar que todo funciona: que un usuario autorizado puede operar y que uno no autorizado es rechazado. Para probar sin tocar datos reales, Firebase ofrece un emulador local y Supabase puede correr en local con su CLI. En esta lección cerramos el ciclo.",
      keyPoints: [
        "Valida en el cliente con Zod para dar feedback inmediato, pero no confíes solo en eso: el frontend puede ser manipulado o llamado directamente por clientes externos. La validación definitiva vive en la base (CHECK constraints, WITH CHECK, Security Rules).",
        "Con z.infer puedes obtener el tipo de TypeScript directamente del esquema de Zod, así tienes una única fuente de verdad para validación y tipos.",
        "Supabase: cada consulta devuelve { data, error }. Un INSERT que viola una política RLS devuelve un error con código 42501. Un SELECT, UPDATE o DELETE bloqueado devuelve un resultado vacío sin error, así que comprueba también que data traiga algo.",
        "Firebase: los errores son excepciones de tipo FirebaseError. El campo code indica la causa: permission-denied (regla de seguridad), unauthenticated, not-found, failed-precondition (por ejemplo, falta un índice).",
        "Traduce los errores técnicos a mensajes claros para el usuario. No muestres detalles internos como nombres de tablas o reglas.",
        "Firebase Emulator Suite permite probar Authentication y Firestore con sus reglas localmente, sin afectar los datos de producción. Se inicia con firebase emulators:start.",
        "La librería @firebase/rules-unit-testing permite escribir pruebas automáticas de tus reglas simulando usuarios distintos, con las funciones assertSucceeds y assertFails.",
        "Supabase puede ejecutarse en local con supabase start (requiere Docker). Para probar RLS, inicia sesión con dos usuarios distintos y verifica que ninguno ve ni modifica los datos del otro.",
        "Prueba siempre los tres escenarios: el flujo correcto, el rechazo por no estar autenticado y el rechazo por intentar acceder a datos de otro usuario.",
      ],
      codeTitle: "Validación con Zod, errores y pruebas de seguridad",
      codeLanguage: "ts",
      codeSnippet: `// npm install zod

// ===== VALIDACIÓN con Zod (lib/validacion.ts) =====
import { z } from "zod";

export const crearTareaSchema = z.object({
  titulo: z.string().trim().min(3, "El título debe tener al menos 3 caracteres").max(120),
  descripcion: z.string().max(500).optional(),
});

// El tipo sale del esquema: una sola fuente de verdad
export type CrearTareaInput = z.infer<typeof crearTareaSchema>;

export function validarTarea(datos: unknown): CrearTareaInput {
  const resultado = crearTareaSchema.safeParse(datos);
  if (!resultado.success) {
    throw new Error(resultado.error.issues.map((i) => i.message).join(". "));
  }
  return resultado.data;
}

// ===== ERRORES en Supabase =====
// const { error } = await supabase.from("tareas").insert({ ... });
// if (error?.code === "42501") {
//   throw new Error("No tienes permiso para realizar esta acción");
// }

// ===== ERRORES en Firebase =====
import { FirebaseError } from "firebase/app";

export function mensajeDeError(e: unknown): string {
  if (e instanceof FirebaseError) {
    if (e.code === "permission-denied") return "No tienes permiso para realizar esta acción";
    if (e.code === "unauthenticated") return "Debes iniciar sesión";
    if (e.code === "failed-precondition") return "Falta un índice en la base de datos";
  }
  return "Ocurrió un error inesperado";
}

// ===== EMULADORES de Firebase =====
// npm install -g firebase-tools
// firebase init emulators          (elige Authentication y Firestore)
// firebase emulators:start         (Auth: 9099, Firestore: 8080, panel: 4000)
//
// Conectar tu app al emulador en desarrollo (lib/firebase.ts):
// import { connectAuthEmulator } from "firebase/auth";
// import { connectFirestoreEmulator } from "firebase/firestore";
// if (process.env.NODE_ENV === "development") {
//   connectAuthEmulator(auth, "http://127.0.0.1:9099");
//   connectFirestoreEmulator(db, "127.0.0.1", 8080);
// }

// ===== PRUEBAS de las Security Rules (npm install -D @firebase/rules-unit-testing) =====
import { readFileSync } from "node:fs";
import { assertFails, assertSucceeds, initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc } from "firebase/firestore";

async function probarReglas() {
  const entorno = await initializeTestEnvironment({
    projectId: "demo-tareas",
    firestore: { rules: readFileSync("firestore.rules", "utf8"), host: "127.0.0.1", port: 8080 },
  });

  const ana = entorno.authenticatedContext("ana").firestore();
  const beto = entorno.authenticatedContext("beto").firestore();
  const anonimo = entorno.unauthenticatedContext().firestore();

  const tareaDeAna = { ownerId: "ana", titulo: "Estudiar reglas", completada: false };

  // 1. Ana puede crear y leer su propia tarea
  await assertSucceeds(setDoc(doc(ana, "tareas/t1"), tareaDeAna));
  await assertSucceeds(getDoc(doc(ana, "tareas/t1")));

  // 2. Beto NO puede leer la tarea de Ana
  await assertFails(getDoc(doc(beto, "tareas/t1")));

  // 3. Un usuario sin sesión NO puede leer nada
  await assertFails(getDoc(doc(anonimo, "tareas/t1")));

  // 4. Beto NO puede crear una tarea a nombre de Ana
  await assertFails(setDoc(doc(beto, "tareas/t2"), { ...tareaDeAna }));

  await entorno.cleanup();
}`,
    },
  ],
  practiceTitle: "Mini proyecto: gestor de tareas con autenticación y reglas de seguridad",
  practiceDescription:
    "Construye una aplicación CRUD de tareas (o notas personales) con autenticación y reglas de seguridad usando Supabase o Firebase, y TypeScript. Elige una plataforma y trabaja siempre sobre un proyecto de prueba o staging. La aplicación debe permitir registrarse e iniciar sesión, listar todas las tareas del usuario autenticado, consultar una tarea por su identificador, crear, editar (total o parcialmente) y eliminar tareas, vinculando cada registro al usuario con user_id (Supabase) u ownerId (Firebase). Protege los datos con Row Level Security o Firestore Security Rules para que cada usuario solo lea y modifique lo suyo, valida la estructura de los datos antes de enviarlos y demuestra con pruebas que el acceso no autorizado es rechazado.",
  practiceChecklist: [
    "Creé un proyecto de prueba (staging) en Supabase o Firebase, instalé el SDK y guardé las credenciales en .env.local, con un .env.example y sin subir secretos a Git.",
    "Definí los tipos de TypeScript del modelo de datos (Tarea) y tipé las funciones del CRUD y la sesión del usuario.",
    "Implementé registro, inicio y cierre de sesión, y leo al usuario autenticado para obtener su id (user.id o user.uid).",
    "Implementé la lectura de todas las tareas del usuario autenticado y la consulta de una tarea específica por su id o docId.",
    "Implementé crear, actualizar (edición total o parcial) y eliminar, asociando cada registro al usuario con user_id u ownerId.",
    "Activé RLS con políticas (auth.uid(), USING y WITH CHECK) o escribí Firestore Security Rules (request.auth, resource.data, request.resource.data) que aíslan los datos por usuario.",
    "Validé la estructura y los tipos de los datos antes de guardar (por ejemplo con Zod) y manejé los errores mostrando mensajes claros.",
    "Probé con dos usuarios distintos el flujo correcto, el rechazo sin sesión y el rechazo al acceder a datos ajenos, usando el emulador de Firebase o un proyecto de Supabase de pruebas.",
  ],
  evidencePlaceholder:
    "Enlace al repositorio con tu CRUD y captura de tus políticas RLS o de tu archivo firestore.rules",
  quiz: [
    {
      id: "sf-q1",
      question: "¿Qué representa principalmente Supabase dentro de una arquitectura moderna?",
      options: [
        "Un motor de estilos CSS.",
        "Una plataforma Backend-as-a-Service basada en PostgreSQL, Auth y Storage.",
        "Un compilador de TypeScript.",
      ],
      correctIndex: 1,
      explanation:
        "Supabase es un BaaS de código abierto que ofrece base de datos PostgreSQL, autenticación, almacenamiento de archivos y más, sin tener que montar tu propio servidor.",
    },
    {
      id: "sf-q2",
      question: "¿Qué base de datos utiliza Supabase por debajo?",
      options: [
        "MongoDB.",
        "SQLite en memoria.",
        "PostgreSQL.",
      ],
      correctIndex: 2,
      explanation:
        "Supabase está construido sobre PostgreSQL, por eso puedes usar SQL, claves foráneas y políticas de seguridad a nivel de fila.",
    },
    {
      id: "sf-q3",
      question: "¿Qué tipo de base de datos es Cloud Firestore en Firebase?",
      options: [
        "NoSQL orientada a documentos y colecciones.",
        "Relacional tabular.",
        "Grafo RDF.",
      ],
      correctIndex: 0,
      explanation:
        "Firestore guarda documentos con campos flexibles dentro de colecciones, a diferencia del modelo de tablas y filas de PostgreSQL.",
    },
    {
      id: "sf-q4",
      question: "¿Qué significa RLS en Supabase?",
      options: [
        "Realtime Log Service.",
        "Row Level Security (seguridad a nivel de fila).",
        "Remote Link Schema.",
      ],
      correctIndex: 1,
      explanation:
        "Row Level Security es una función de PostgreSQL que decide, fila por fila, qué puede leer o modificar cada usuario según las políticas que definas.",
    },
    {
      id: "sf-q5",
      question: "¿Qué ocurre en Supabase si activas RLS en una tabla y no creas ninguna política (policy)?",
      options: [
        "Todos pueden leer y escribir.",
        "Se borra la tabla.",
        "Se bloquea el acceso por defecto a través de la API pública hasta crear políticas.",
      ],
      correctIndex: 2,
      explanation:
        "Con RLS activa, el acceso está denegado por defecto. Solo se permite lo que una política autorice explícitamente.",
    },
    {
      id: "sf-q6",
      question: "En una política RLS de Supabase, ¿qué función obtiene el UUID del usuario autenticado?",
      options: [
        "auth.uid()",
        "current_user_id()",
        "session.user()",
      ],
      correctIndex: 0,
      explanation:
        "auth.uid() devuelve el UUID del usuario que hace la petición, tomado de su token. Se compara con la columna user_id de cada fila.",
    },
    {
      id: "sf-q7",
      question: "En PostgreSQL / Supabase, ¿qué diferencia hay entre USING y WITH CHECK en una política?",
      options: [
        "No hay diferencia.",
        "USING filtra filas existentes (lectura, actualización, borrado) y WITH CHECK valida filas nuevas o resultantes.",
        "USING es solo para DELETE.",
      ],
      correctIndex: 1,
      explanation:
        "USING define qué filas ya existentes puede ver o tocar el usuario. WITH CHECK valida los datos que se intentan escribir, por ejemplo para impedir que cambie el dueño de una fila.",
    },
    {
      id: "sf-q8",
      question: "En Firebase Firestore Security Rules, ¿qué objeto representa al usuario autenticado en la petición?",
      options: [
        "request.auth",
        "context.auth",
        "firestore.user",
      ],
      correctIndex: 0,
      explanation:
        "request.auth contiene al usuario autenticado y su uid. Si no hay sesión iniciada, vale null.",
    },
    {
      id: "sf-q9",
      question: "En Firestore Security Rules, ¿qué representa resource.data?",
      options: [
        "La configuración del SDK.",
        "Las credenciales del proyecto.",
        "Los datos actuales del documento ya almacenado en la base de datos.",
      ],
      correctIndex: 2,
      explanation:
        "resource.data es el estado actual del documento que ya existe. Se usa, por ejemplo, para comprobar que el ownerId guardado coincide con el usuario que intenta leer o modificar.",
    },
    {
      id: "sf-q10",
      question: "En Firestore Security Rules, ¿qué representa request.resource.data?",
      options: [
        "El historial de cambios.",
        "El estado propuesto/entrante del documento en una operación de escritura (create o update).",
        "El nombre de la colección.",
      ],
      correctIndex: 1,
      explanation:
        "request.resource.data es cómo quedaría el documento si la escritura se aprueba. Sirve para validar los datos que se están intentando guardar.",
    },
    {
      id: "sf-q11",
      question: "¿Qué regla de Firestore permite leer y escribir solo si el usuario ha iniciado sesión?",
      options: [
        "allow read, write: if request.auth != null;",
        "allow read, write: if true;",
        "allow read, write: if request.auth == null;",
      ],
      correctIndex: 0,
      explanation:
        "request.auth != null exige una sesión iniciada. Ojo: permite acceso a cualquier usuario autenticado, así que para datos privados además hay que comparar el dueño del documento.",
    },
    {
      id: "sf-q12",
      question: "¿Por qué NO se debe dejar allow read, write: if true; en producción en Firestore?",
      options: [
        "Porque ralentiza las consultas.",
        "Porque impide usar TypeScript.",
        "Porque permite que cualquier persona con acceso público lea o modifique datos sin restricción.",
      ],
      correctIndex: 2,
      explanation:
        "Esa regla deja la base completamente abierta: cualquiera que conozca tu proyecto podría leer, modificar o borrar todos los datos.",
    },
    {
      id: "sf-q13",
      question: "¿Dónde se debe guardar de forma segura la clave secreta / service role de Supabase en un entorno servidor?",
      options: [
        "En código frontend público.",
        "En variables de entorno del servidor (nunca expuesta en el cliente).",
        "En un comentario del código.",
      ],
      correctIndex: 1,
      explanation:
        "La clave secret (o la legacy service_role) ignora las políticas RLS y da acceso total. Debe vivir solo en variables de entorno del servidor, nunca con prefijo NEXT_PUBLIC_ ni en el navegador.",
    },
    {
      id: "sf-q14",
      question: "¿Qué operación CRUD corresponde a insert() en Supabase o addDoc() / setDoc() en Firebase?",
      options: [
        "Read.",
        "Delete.",
        "Create.",
      ],
      correctIndex: 2,
      explanation:
        "insert() y addDoc() crean un registro nuevo: es la C de CRUD (Create).",
    },
    {
      id: "sf-q15",
      question: "¿Qué operación CRUD corresponde a delete() en Supabase o deleteDoc() en Firebase?",
      options: [
        "Update.",
        "Delete.",
        "Read.",
      ],
      correctIndex: 1,
      explanation:
        "delete() y deleteDoc() eliminan un registro: es la D de CRUD (Delete). Recuerda usar siempre un filtro para no borrar más de lo debido.",
    },
    {
      id: "sf-q16",
      question: "¿Qué ventaja aporta TypeScript al trabajar con SDKs de Supabase o Firebase?",
      options: [
        "Ayuda a tipar respuestas, modelos de datos y evitar errores de propiedades en desarrollo.",
        "Reemplaza las reglas de seguridad de la base de datos.",
        "Hace innecesaria la autenticación.",
      ],
      correctIndex: 0,
      explanation:
        "Los tipos te avisan de errores mientras programas y dan autocompletado, pero no reemplazan ni la autenticación ni las reglas de seguridad, porque no existen en producción.",
    },
    {
      id: "sf-q17",
      question: "¿Por qué sigue siendo necesaria la validación de datos y las reglas de seguridad en el backend/BD aunque ya valides en el frontend?",
      options: [
        "Para reducir el tamaño del bundle CSS.",
        "Porque TypeScript no funciona en el navegador.",
        "Porque el frontend puede ser manipulado o llamado directamente por clientes externos.",
      ],
      correctIndex: 2,
      explanation:
        "Cualquiera puede saltarse tu interfaz y enviar peticiones directamente a la base de datos. Solo las reglas y validaciones del lado de la base de datos son una defensa real.",
    },
    {
      id: "sf-q18",
      question: "En Firestore, ¿qué es una colección?",
      options: [
        "Una columna SQL.",
        "Un contenedor de documentos organizados jerárquicamente.",
        "Una variable de entorno.",
      ],
      correctIndex: 1,
      explanation:
        "Una colección agrupa documentos (por ejemplo, tareas). Cada documento puede a su vez contener subcolecciones.",
    },
    {
      id: "sf-q19",
      question: "¿Qué permite hacer el emulador local de Firebase (Firebase Emulator Suite)?",
      options: [
        "Probar autenticación, Firestore y reglas de seguridad localmente sin afectar datos de producción.",
        "Compilar código C++.",
        "Migrar tablas de MySQL a Oracle.",
      ],
      correctIndex: 0,
      explanation:
        "El emulador reproduce Authentication y Firestore en tu computadora, de modo que puedes probar tu CRUD y tus reglas sin tocar datos reales.",
    },
    {
      id: "sf-q20",
      question: "¿Cuál es una buena práctica de seguridad al diseñar un CRUD multiusuario?",
      options: [
        "Confiar únicamente en un ID enviado desde el cliente sin verificar la identidad del usuario.",
        "Desactivar la autenticación durante las pruebas en producción.",
        "Vincular cada registro al identificador del usuario autenticado y validar propiedad en las reglas.",
      ],
      correctIndex: 2,
      explanation:
        "Cada registro debe guardar el id de su dueño (user_id u ownerId) y las reglas deben comparar ese valor con el usuario autenticado. Nunca se debe confiar en un id enviado por el cliente.",
    },
  ],
  resources: [
    { label: "Supabase: documentación oficial", url: "https://supabase.com/docs", type: "Documentación" },
    { label: "Supabase: Row Level Security", url: "https://supabase.com/docs/guides/database/postgres/row-level-security", type: "Guía" },
    { label: "Supabase: Auth", url: "https://supabase.com/docs/guides/auth", type: "Documentación" },
    { label: "Firebase: documentación oficial", url: "https://firebase.google.com/docs", type: "Documentación" },
    { label: "Firebase: Cloud Firestore", url: "https://firebase.google.com/docs/firestore", type: "Documentación" },
    { label: "Firebase: Security Rules (Get Started)", url: "https://firebase.google.com/docs/firestore/security/get-started", type: "Guía" },
    { label: "Firebase: Structuring Security Rules", url: "https://firebase.google.com/docs/firestore/security/rules-structure", type: "Referencia" },
    { label: "TypeScript: Handbook", url: "https://www.typescriptlang.org/docs/handbook/intro.html", type: "Referencia" },
  ],
  },
  {
  id: "mod-5-notion",
  order: 5,
  slug: "notion",
  technology: "Notion",
  shortTitle: "Notion",
  category: "Productividad y Documentación",
  icon: "description",
  accentColor: "#374151",
  estimatedTime: "45 min",
  whatInternLearns: "Organización de tareas y documentación de proyectos en Notion",
  suggestedFormat: "Guía rápida + plantilla de uso (mini proyecto)",
  overview:
    "Aprende a organizar tus tareas y a documentar proyectos en Notion sin complicaciones. Armarás un espacio de trabajo sencillo: una página principal con una sección de documentación, una base de datos de tareas con vista de tablero (Kanban) y de tabla, y una plantilla para crear nuevas tareas o notas en un clic.",
  objectives: [
    "Crear páginas y dar formato al contenido con bloques y la barra de comandos (/).",
    "Construir una base de datos de tareas y mostrarla en distintas vistas (Tabla, Tablero y Lista).",
    "Definir propiedades básicas como Estado, Fecha, Prioridad y Etiqueta para dar estructura a cada tarea.",
    "Crear una plantilla de página para documentar tareas y notas rápidamente, de forma consistente.",
  ],
  lessons: [
    {
      id: "nt-l1",
      title: "Páginas, bloques y barra de comandos (/)",
      duration: "8 min",
      summary:
        "Notion funciona con una idea simple: todo es una página, y cada página está hecha de bloques. Un bloque es una pieza de contenido: un párrafo, un título, una lista, una imagen, un fragmento de código, una tarea con casilla. Los bloques se pueden mover, duplicar y transformar de un tipo a otro. Para insertarlos no necesitas buscar en menús: escribes una barra diagonal (/) y aparece la barra de comandos con todos los tipos disponibles. En esta lección vamos a ver cómo se construye una página y qué atajos te ahorran tiempo.",
      keyPoints: [
        "Página: la unidad básica de Notion. Puede contener texto, bases de datos y otras páginas (subpáginas), así que puedes organizar la información de forma jerárquica.",
        "Bloque: cada elemento dentro de una página (texto, título, lista, imagen, código, divisor, etc.). Al pasar el cursor sobre un bloque aparece un controlador (⋮⋮) que sirve para arrastrarlo o abrir sus opciones.",
        "Barra de comandos: escribe / en una línea vacía y empieza a teclear el nombre del bloque que quieres (por ejemplo /titulo, /lista, /codigo, /tabla). Con las flechas eliges y con Enter lo insertas.",
        "Atajos de Markdown: puedes escribir el símbolo seguido de un espacio para crear el bloque al instante. Por ejemplo, # crea un título grande, ## uno mediano, - crea una lista con viñetas y [] crea una casilla de tarea.",
        "Menciones con @: escribe @ para mencionar a una persona, una página o una fecha. Sirve para enlazar documentos entre sí y avisar a alguien del equipo.",
        "Turn into (convertir en): cualquier bloque se puede transformar en otro tipo sin reescribirlo, por ejemplo, un párrafo en un título o una lista en una lista de tareas.",
        "Una buena página tiene un título claro, encabezados que dividan las secciones y bloques de tamaño razonable. Evita los textos largos sin estructura.",
        "Nombres de menús: Notion cambia de vez en cuando sus nombres e íconos, y puede mostrarse en español o en inglés según tu configuración. Si no encuentras una opción, usa la barra de comandos (/) o el buscador.",
      ],
      codeTitle: "Atajos para escribir más rápido",
      codeLanguage: "text",
      codeSnippet: `BARRA DE COMANDOS
  /                 abre el menú de bloques
  /titulo           inserta un encabezado
  /lista            inserta una lista con viñetas
  /codigo           inserta un bloque de código (puedes elegir el lenguaje)
  /tabla            inserta una tabla simple
  /divisor          inserta una línea separadora

ATAJOS DE MARKDOWN (símbolo + espacio, al inicio de la línea)
  # + espacio       Título 1
  ## + espacio      Título 2
  ### + espacio     Título 3
  - + espacio       Lista con viñetas
  1. + espacio      Lista numerada
  [] + espacio      Lista de tareas (casilla)
  > + espacio       Bloque desplegable (toggle)
  --- (tres guiones) Divisor
  \`\`\` (tres comillas invertidas)  Bloque de código

MENCIONES
  @nombre           menciona a una persona o una página
  @hoy              menciona una fecha`,
    },
    {
      id: "nt-l2",
      title: "Bases de datos simples: Tabla, Tablero Kanban y Lista",
      duration: "10 min",
      summary:
        "Una lista de tareas escrita como texto se vuelve difícil de manejar en cuanto crece. Una base de datos de Notion resuelve eso: cada tarea es una página con propiedades (estado, fecha, prioridad) que puedes filtrar, ordenar y agrupar. Lo más potente es que los datos se guardan una sola vez y se pueden ver de varias formas, llamadas vistas. En esta lección vamos a crear una base de datos de tareas y a ver cómo cambiar entre Tabla, Tablero y Lista sin duplicar nada.",
      keyPoints: [
        "Base de datos: una colección de páginas (los registros) que comparten las mismas propiedades. Cada fila de la tabla es una página que, además de sus propiedades, puede tener contenido propio, como notas, enlaces o imágenes.",
        "Vista: una forma de mostrar los mismos datos. Los cambios en una vista se reflejan en todas, porque los datos no se duplican. Puedes tener la misma base de datos como Tabla y como Tablero al mismo tiempo.",
        "Tabla (Table): filas y columnas, ideal para ver muchas tareas a la vez y editar sus propiedades rápidamente.",
        "Tablero (Board): tarjetas organizadas en columnas, al estilo Kanban. Se agrupa por una propiedad (como Estado) y las tarjetas se arrastran de una columna a otra para cambiar su valor. Es la vista ideal para mover tareas entre Por hacer, En progreso y Listo.",
        "Lista (List): una vista minimalista, útil para notas de reunión, documentos o elementos que no necesitan muchas columnas.",
        "Otras vistas: Calendario (Calendar) muestra los elementos en una fecha, Línea de tiempo (Timeline) los muestra como barras en el tiempo, al estilo Gantt, y Galería (Gallery) los muestra como tarjetas visuales. Notion también va sumando vistas nuevas: revisa la lista actual al agregar una vista.",
        "Para agregar una vista, usa el botón + junto a las pestañas de vista en la parte superior de la base de datos y elige el tipo. Para agrupar un tablero, abre la configuración de la vista y elige la propiedad por la que se agrupa.",
        "Filtros y orden: cada vista puede tener sus propios filtros y orden. Por ejemplo, una vista Mis tareas que muestre solo lo que no está en Listo, ordenado por fecha límite.",
        "Crea la base de datos como página completa o en línea (dentro de otra página). Para la página principal del proyecto conviene la versión en línea, así queda junto a la documentación.",
      ],
      codeTitle: "Cómo se ve una base de datos de tareas en dos vistas",
      codeLanguage: "text",
      codeSnippet: `VISTA TABLA (editas propiedades rápido)
  Tarea                    | Estado       | Prioridad | Fecha límite
  -------------------------|--------------|-----------|-------------
  Configurar repositorio   | Listo        | Alta      | 2026-12-18
  Crear la base de datos   | En progreso  | Media     | 2026-12-20
  Redactar documentación   | Por hacer    | Media     | 2026-12-22

VISTA TABLERO (agrupado por Estado: arrastras las tarjetas)
  ┌ Por hacer ──────────┐ ┌ En progreso ─────────┐ ┌ Listo ────────────────┐
  │ Redactar            │ │ Crear la base        │ │ Configurar            │
  │ documentación       │ │ de datos             │ │ repositorio           │
  └─────────────────────┘ └──────────────────────┘ └───────────────────────┘

Los datos son los mismos en ambas vistas: si arrastras una tarjeta a "Listo",
en la tabla el Estado de esa tarea cambia a "Listo" automáticamente.`,
    },
    {
      id: "nt-l3",
      title: "Propiedades básicas: Estado, Fecha, Prioridad y Etiqueta",
      duration: "8 min",
      summary:
        "Las propiedades son los campos de datos de cada registro. Son lo que convierte una página cualquiera en una tarea que se puede filtrar, ordenar y agrupar. Cada propiedad tiene un tipo (texto, fecha, selección, etc.) que determina qué valores acepta. Elegir el tipo correcto es lo más importante: una fecha escrita como texto no se puede mostrar en un calendario. En esta lección vamos a elegir las propiedades que necesita una base de datos de tareas.",
      keyPoints: [
        "Tarea (Título): toda base de datos tiene una propiedad de título, que es el nombre de cada página. Dale un nombre descriptivo, como Tarea.",
        "Estado (Status): propiedad pensada para seguir el progreso. Sus opciones se agrupan en tres fases (por hacer, en progreso y completado) y puedes renombrarlas, por ejemplo, a Por hacer, En progreso y Listo. Es la propiedad ideal para agrupar el tablero.",
        "Prioridad (Select): permite elegir una sola opción de una lista que tú defines, por ejemplo Alta, Media o Baja.",
        "Etiqueta (Multi-select): permite elegir varias opciones a la vez, por ejemplo Frontend, Backend o Documentación. Sirve para clasificar tareas por tema.",
        "Fecha límite (Date): guarda una fecha, y opcionalmente un rango o una hora. Es lo que permite usar las vistas de Calendario y Línea de tiempo.",
        "Otros tipos útiles: Persona (Person) para asignar un responsable, URL para enlazar un Pull Request o un entregable, Casilla (Checkbox) para sí o no, y Número y Texto para datos simples.",
        "Para agregar una propiedad, usa el botón + al lado de la última columna de la tabla, escribe su nombre y elige su tipo. Para editarla, haz clic en su encabezado.",
        "Usa nombres claros y consistentes, y los mismos en todo el equipo (Estado, Prioridad, Fecha límite). Si cada persona inventa los suyos, no se podrá filtrar ni comparar.",
        "No exageres: empieza con pocas propiedades y agrega otras solo cuando las necesites. Una base de datos con demasiados campos nadie la llena.",
      ],
      codeTitle: "Propiedades recomendadas para una base de datos de tareas",
      codeLanguage: "text",
      codeSnippet: `PROPIEDAD         TIPO            EJEMPLO DE VALORES
----------------  --------------  ----------------------------------
Tarea             Título          Configurar repositorio
Estado            Status          Por hacer · En progreso · Listo
Prioridad         Select          Alta · Media · Baja
Fecha límite      Date            2026-12-22
Etiqueta          Multi-select    Frontend · Backend · Documentación
Responsable       Person          (la persona asignada)
Evidencia         URL             https://github.com/usuario/repo/pull/12

Regla práctica:
  ¿Una sola opción de una lista?   -> Select
  ¿Varias opciones a la vez?       -> Multi-select
  ¿Seguir el avance?               -> Status
  ¿Una fecha?                      -> Date (no texto)`,
    },
    {
      id: "nt-l4",
      title: "Plantillas de página para documentación rápida",
      duration: "8 min",
      summary:
        "Cuando creas muchas veces el mismo tipo de página (una nota de reunión, una tarea con su checklist, una ficha técnica), repetir la estructura a mano es lento y cada persona termina haciéndola distinta. Una plantilla de base de datos guarda esa estructura con sus propiedades y contenido ya listos, y permite crear una página nueva en un clic. En esta lección vamos a crear una plantilla para nuevas tareas y a ver cómo usarla.",
      keyPoints: [
        "Una plantilla es una página modelo dentro de una base de datos. Al usarla, Notion crea una página nueva con las propiedades y el contenido ya completos.",
        "Para crear una: despliega la flecha junto al botón New (Nuevo) en la parte superior de la base de datos y elige + New template. El título de la página se convierte en el nombre de la plantilla.",
        "Dentro de la plantilla puedes dejar valores predefinidos en las propiedades (por ejemplo, Estado en Por hacer o Prioridad en Media) y agregar contenido: encabezados, una lista de tareas, un bloque de código o enlaces.",
        "Para usarla: despliega la flecha junto al botón New y elige la plantilla. Se crea una página nueva con la estructura lista; ponle un título propio y completa los datos.",
        "Plantillas repetitivas: puedes programar una plantilla para que cree páginas automáticamente cada día, semana, mes o año. En el menú de la plantilla (•••) busca la opción Repeat. Es útil para reportes semanales o minutas periódicas.",
        "Una plantilla no cambia las páginas que ya creaste: solo afecta a las nuevas. Si mejoras la plantilla, las páginas anteriores se quedan como estaban.",
        "Crea pocas plantillas y con un propósito claro: una para tareas, una para notas de reunión y una para documentación técnica son suficientes para empezar.",
        "No confundas esto con una plantilla del catálogo de Notion: esas son espacios de trabajo completos que puedes duplicar. Son una buena fuente de inspiración y están en la galería oficial de plantillas.",
      ],
      codeTitle: "Contenido sugerido para la plantilla de tarea",
      codeLanguage: "markdown",
      codeSnippet: `Propiedades predefinidas de la plantilla:
  Estado: Por hacer     Prioridad: Media

# Descripción
¿Qué hay que hacer y por qué?

## Criterios de aceptación
- [ ] El resultado se puede probar
- [ ] Está documentado
- [ ] Se enlazó el Pull Request en la propiedad Evidencia

## Notas y enlaces
- Enlace relevante:

## Bloqueos
Escribe aquí cualquier cosa que impida avanzar.`,
    },
    {
      id: "nt-l5",
      title: "Documentación clara: la página principal del proyecto",
      duration: "8 min",
      summary:
        "Documentar bien ahorra horas al equipo: cualquier persona nueva debería entender el proyecto en pocos minutos. La forma más práctica de lograrlo en Notion es una página principal que reúna, en un solo lugar, la documentación y la base de datos de tareas. En esta lección vamos a ver qué debe tener esa página y cómo escribir documentación que otros puedan seguir sin preguntarte.",
      keyPoints: [
        "Estructura de la página principal: arriba, una sección de documentación (resumen del proyecto, enlaces importantes y notas de reunión) y abajo, la base de datos de tareas con sus vistas.",
        "Resumen del proyecto: dos o tres líneas con el objetivo, quiénes participan y el estado actual. Es lo primero que se lee, así que debe ser breve.",
        "Enlaces importantes: repositorio, diseño, entorno de pruebas (staging) y documentación oficial. Un solo lugar evita preguntar por un enlace una y otra vez.",
        "Notas de reunión: una por reunión, con fecha, asistentes, decisiones tomadas y siguientes pasos con responsable. Una base de datos de notas con su plantilla las mantiene ordenadas.",
        "Usa encabezados jerárquicos (H1, H2, H3) y bloques de código con el lenguaje indicado. Así la página es más fácil de leer y se puede navegar con una tabla de contenidos.",
        "Pasos reproducibles: si documentas cómo hacer algo, escribe cada paso numerado y pensado para que otra persona lo repita sin tu ayuda. Incluye capturas cuando ayuden.",
        "Seguridad: nunca escribas contraseñas, claves de API ni secretos en una página de Notion. Documenta dónde se guardan (por ejemplo, en variables de entorno), pero no su valor.",
        "Mantén la documentación viva: actualízala cuando algo cambie. Una documentación desactualizada es peor que ninguna.",
        "Vincula el trabajo con la evidencia: agrega a cada tarea el enlace de su Pull Request o entregable en una propiedad de tipo URL.",
      ],
      codeTitle: "Esqueleto de la página principal del proyecto",
      codeLanguage: "markdown",
      codeSnippet: `# Nombre del proyecto

## Resumen
Qué hacemos, para quién y en qué estado está.

## Enlaces importantes
- Repositorio:
- Entorno de pruebas (staging):
- Diseño:

## Notas de reunión
(base de datos en línea con una plantilla "Nota de reunión")
- Fecha · Asistentes · Decisiones · Próximos pasos

## Tareas
(base de datos en línea con dos vistas)
- Tablero (agrupado por Estado): Por hacer · En progreso · Listo
- Tabla: Tarea · Estado · Prioridad · Fecha límite`,
    },
  ],
  practiceTitle: "Mini proyecto: página principal de proyecto en Notion",
  practiceDescription:
    "Crea en Notion una página principal para un proyecto (puede ser uno de tus módulos anteriores). Debe incluir una sección de documentación con el resumen del proyecto, enlaces importantes y notas de reunión, y una base de datos de tareas con dos vistas: un Tablero (Kanban) agrupado por Estado con las columnas Por hacer, En progreso y Listo, y una Tabla con las propiedades Tarea, Estado, Prioridad y Fecha límite. Agrega además una plantilla de página para crear nuevas tareas o notas en un clic, y comprueba que funciona creando al menos dos tareas con ella.",
  practiceChecklist: [
    "Creé la página principal del proyecto con un título claro y encabezados que dividen las secciones.",
    "Escribí la sección de documentación con el resumen del proyecto, enlaces importantes y notas de reunión.",
    "Creé la base de datos de tareas con las propiedades Tarea, Estado, Prioridad y Fecha límite, eligiendo el tipo correcto para cada una.",
    "Configuré una vista de Tablero (Kanban) agrupada por Estado con las columnas Por hacer, En progreso y Listo.",
    "Configuré una vista de Tabla con las propiedades Tarea, Estado, Prioridad y Fecha límite, sobre la misma base de datos.",
    "Creé una plantilla de página para nuevas tareas o notas, con propiedades predefinidas y una estructura base.",
    "Probé el flujo completo: creé dos tareas con la plantilla y las moví entre columnas en el tablero.",
    "Revisé que no haya contraseñas, claves ni datos sensibles en la página.",
  ],
  evidencePlaceholder:
    "Enlace a tu página de Notion (con permiso de lectura) o capturas del tablero, la tabla y la plantilla",
  quiz: [
    {
      id: "nt-q1",
      question: "¿Qué tecla abre el menú rápido para insertar bloques en Notion?",
      options: ["/", "#", "@"],
      correctIndex: 0,
      explanation:
        "La barra diagonal (/) abre la barra de comandos, donde eliges el tipo de bloque que quieres insertar. El símbolo # crea títulos y @ sirve para mencionar.",
    },
    {
      id: "nt-q2",
      question: "¿Cuál es la vista ideal para mover tareas entre \"Por hacer\", \"En progreso\" y \"Listo\"?",
      options: ["Galería", "Tablero (Board)", "Línea de tiempo"],
      correctIndex: 1,
      explanation:
        "El Tablero agrupa las tarjetas en columnas según una propiedad (como Estado) y permite arrastrarlas de una columna a otra para cambiar su valor.",
    },
    {
      id: "nt-q3",
      question: "¿Qué son las \"propiedades\" en una base de datos de Notion?",
      options: [
        "Los colores del tema.",
        "Los permisos de usuario.",
        "Los campos de datos de cada registro (Estado, Fecha, Etiqueta, etc.).",
      ],
      correctIndex: 2,
      explanation:
        "Las propiedades son los campos que describen cada registro. Gracias a ellas puedes filtrar, ordenar y agrupar la información.",
    },
    {
      id: "nt-q4",
      question: "¿Para qué sirve una plantilla dentro de una base de datos?",
      options: [
        "Para borrar registros antiguos.",
        "Para crear páginas nuevas con una estructura ya lista.",
        "Para exportar a SQL.",
      ],
      correctIndex: 1,
      explanation:
        "Una plantilla guarda propiedades y contenido predefinidos, de modo que cada página nueva nace con la misma estructura y no hay que armarla a mano.",
    },
    {
      id: "nt-q5",
      question: "¿Puedes mostrar la misma base de datos como Tabla y como Tablero al mismo tiempo?",
      options: [
        "Sí, creando diferentes vistas de la misma base de datos.",
        "No, debes duplicar los datos.",
        "Solo en el plan de pago.",
      ],
      correctIndex: 0,
      explanation:
        "Las vistas son distintas formas de mostrar los mismos datos, sin duplicarlos. Un cambio hecho en una vista se refleja en todas.",
    },
    {
      id: "nt-q6",
      question: "En Notion, ¿qué es un \"bloque\"?",
      options: [
        "Un usuario al que se le restringió el acceso.",
        "Un permiso de edición.",
        "Una unidad de contenido (texto, título, lista, imagen, código...) que se puede mover y transformar.",
      ],
      correctIndex: 2,
      explanation:
        "Toda página de Notion se construye con bloques. Cada uno es una pieza de contenido que puedes arrastrar, duplicar o convertir en otro tipo.",
    },
    {
      id: "nt-q7",
      question: "¿Qué ocurre si escribes # seguido de un espacio al inicio de una línea?",
      options: [
        "La línea se convierte en un título grande (Título 1).",
        "Se inserta un comentario oculto.",
        "Se elimina el bloque actual.",
      ],
      correctIndex: 0,
      explanation:
        "Notion reconoce atajos de Markdown. # más espacio crea un Título 1, ## un Título 2 y ### un Título 3.",
    },
    {
      id: "nt-q8",
      question: "¿Qué propiedad conviene usar para seguir el progreso de una tarea (por hacer, en progreso, listo)?",
      options: [
        "Número.",
        "Estado (Status), cuyas opciones se agrupan en tres fases: por hacer, en progreso y completado.",
        "URL.",
      ],
      correctIndex: 1,
      explanation:
        "La propiedad Estado está pensada para el avance de una tarea, y sus opciones se pueden renombrar. Además es la que normalmente se usa para agrupar el tablero.",
    },
    {
      id: "nt-q9",
      question: "¿Qué tipo de propiedad conviene usar para la fecha límite de una tarea?",
      options: ["Casilla de verificación (Checkbox).", "Email.", "Fecha (Date)."],
      correctIndex: 2,
      explanation:
        "Una propiedad de tipo Fecha guarda fechas reales, lo que permite ordenarlas, filtrarlas y verlas en las vistas de Calendario y Línea de tiempo. Escribirla como texto impide hacerlo.",
    },
    {
      id: "nt-q10",
      question: "En una base de datos de Notion, ¿qué es cada registro (fila)?",
      options: [
        "Un archivo CSV independiente.",
        "Una página con propiedades que además puede tener contenido propio.",
        "Una cuenta de usuario.",
      ],
      correctIndex: 1,
      explanation:
        "Cada registro es una página completa: tiene sus propiedades y también puede contener notas, listas, imágenes o enlaces en su interior.",
    },
    {
      id: "nt-q11",
      question: "¿Qué vista muestra los elementos ubicados en un calendario según su fecha?",
      options: ["Calendario (Calendar).", "Lista (List).", "Galería (Gallery)."],
      correctIndex: 0,
      explanation:
        "La vista Calendario coloca cada elemento en el día que indica su propiedad de fecha, lo que ayuda a planificar y a ver fechas clave.",
    },
    {
      id: "nt-q12",
      question: "¿Qué vista muestra las tareas como barras a lo largo del tiempo, al estilo de un diagrama de Gantt?",
      options: ["Tabla (Table).", "Galería (Gallery).", "Línea de tiempo (Timeline)."],
      correctIndex: 2,
      explanation:
        "La Línea de tiempo muestra la duración de cada elemento como una barra, lo que sirve para ver la duración de un proyecto y sus fechas límite.",
    },
    {
      id: "nt-q13",
      question: "¿Para qué sirve un filtro en una vista de una base de datos?",
      options: [
        "Borra de forma permanente los registros que no coinciden.",
        "Muestra solo los registros que cumplen una condición, sin eliminar los demás datos.",
        "Cambia los permisos de los miembros del equipo.",
      ],
      correctIndex: 1,
      explanation:
        "Un filtro solo cambia lo que se ve en esa vista. Los datos siguen existiendo en la base de datos y se muestran en las demás vistas.",
    },
    {
      id: "nt-q14",
      question: "¿Cómo se crea una plantilla dentro de una base de datos?",
      options: [
        "Desplegando la flecha junto al botón New (Nuevo) y eligiendo + New template.",
        "Eliminando la base de datos y creándola de nuevo.",
        "Instalando una extensión del navegador.",
      ],
      correctIndex: 0,
      explanation:
        "Desde el menú desplegable del botón New de la base de datos eliges crear una nueva plantilla, y ahí defines sus propiedades y su contenido.",
    },
    {
      id: "nt-q15",
      question: "¿Qué permite hacer una plantilla repetitiva en una base de datos?",
      options: [
        "Duplicar toda la base de datos cada mes.",
        "Bloquear la edición de la página.",
        "Crear páginas automáticamente a partir de la plantilla de forma periódica (diaria, semanal, mensual o anual).",
      ],
      correctIndex: 2,
      explanation:
        "Con la opción Repeat de la plantilla puedes programar que se cree una página nueva cada cierto tiempo, algo muy útil para reportes semanales o minutas periódicas.",
    },
    {
      id: "nt-q16",
      question: "¿Cuál es una buena práctica al nombrar las propiedades de una base de datos compartida?",
      options: [
        "Que cada persona use nombres distintos para las mismas propiedades.",
        "Usar nombres claros y consistentes para todo el equipo (Estado, Prioridad, Fecha límite).",
        "Evitar las propiedades y escribir todo en el título.",
      ],
      correctIndex: 1,
      explanation:
        "Nombres claros y consistentes hacen que todos entiendan los datos y que los filtros y las vistas funcionen igual para todo el equipo.",
    },
    {
      id: "nt-q17",
      question: "¿Qué debe incluir la sección de documentación de la página principal de un proyecto?",
      options: [
        "Resumen del proyecto, enlaces importantes y notas de reunión.",
        "Solo capturas de pantalla sin texto.",
        "Las contraseñas del equipo en texto plano.",
      ],
      correctIndex: 0,
      explanation:
        "Un resumen, los enlaces clave y las notas de reunión permiten que cualquier persona entienda el proyecto rápido. Las contraseñas y claves nunca deben escribirse en la documentación.",
    },
    {
      id: "nt-q18",
      question: "¿Por qué conviene usar encabezados (H1, H2, H3) en una página de documentación?",
      options: [
        "Solo cambian el color de fondo de la página.",
        "Son obligatorios para poder guardar la página.",
        "Dan estructura a la página, facilitan la lectura y permiten navegarla con una tabla de contenidos.",
      ],
      correctIndex: 2,
      explanation:
        "Los encabezados dividen el contenido en secciones y hacen la página fácil de recorrer, especialmente cuando es larga.",
    },
    {
      id: "nt-q19",
      question: "¿Para qué sirve escribir @ en una página de Notion?",
      options: [
        "Ejecutar código TypeScript.",
        "Mencionar a una persona, una página o una fecha.",
        "Borrar el bloque actual.",
      ],
      correctIndex: 1,
      explanation:
        "Con @ puedes mencionar a alguien del equipo, enlazar otra página o insertar una fecha, lo que conecta tu documentación y avisa a las personas mencionadas.",
    },
    {
      id: "nt-q20",
      question: "¿Cuál es una buena práctica para dejar evidencia del trabajo en una tarea completada?",
      options: [
        "Vincular el Pull Request o entregable en una propiedad de la tarea (por ejemplo, de tipo URL).",
        "Dejar la tarea sin estado para no olvidarla.",
        "Copiar el código completo en el título de la tarea.",
      ],
      correctIndex: 0,
      explanation:
        "Una propiedad de tipo URL con el enlace al Pull Request o al entregable deja la evidencia a un clic, sin llenar la tarea de texto.",
    },
  ],
  resources: [
    { label: "Notion: centro de ayuda oficial", url: "https://www.notion.so/help", type: "Documentación" },
    { label: "Notion: guía de bases de datos", url: "https://www.notion.so/help/intro-to-databases", type: "Guía" },
    { label: "Notion: propiedades de una base de datos", url: "https://www.notion.com/help/database-properties", type: "Referencia" },
    { label: "Notion: plantillas de bases de datos", url: "https://www.notion.com/help/database-templates", type: "Guía" },
    { label: "Notion: galería de plantillas oficiales", url: "https://www.notion.so/templates", type: "Plantilla" },
  ],
  },
  {
    id: "mod-6-make",
    order: 6,
    slug: "make",
    technology: "Make",
    shortTitle: "Make",
    category: "Automatización No-Code",
    icon: "hub",
    accentColor: "#7C3AED",
    estimatedTime: "45-60 min",
    whatInternLearns: "Automatizaciones sin código, integraciones y escenarios visuales",
    suggestedFormat: "Tutorial práctico + proyecto integrador",
    overview:
      "Aprende a crear automatizaciones sin código mediante escenarios visuales en Make. Construirás un flujo completo que recibe datos, los procesa y conecta aplicaciones externas con disparadores, módulos, filtros, routers, mapeo de datos y monitoreo.",
    objectives: [
      "Explicar qué es Make y cómo funcionan sus escenarios y módulos.",
      "Configurar disparadores, acciones y búsquedas, incluidas conexiones y autenticación.",
      "Mapear datos y variables entre módulos.",
      "Usar filtros, routers y manejadores de errores para controlar un flujo.",
      "Programar, probar y monitorear ejecuciones de forma segura.",
    ],
    lessons: [
      {
        id: "mk-l1",
        title: "Qué es Make y cómo funcionan los escenarios",
        duration: "8 min",
        summary:
          "Make permite crear flujos visuales llamados escenarios. Un escenario está formado por módulos conectados y representa una automatización que se ejecuta desde un disparador hasta una o varias acciones.",
        keyPoints: [
          "Un escenario es un flujo de automatización compuesto por módulos conectados.",
          "Los datos viajan entre módulos como bundles (conjuntos de datos).",
          "Un trigger inicia la ejecución; los módulos siguientes realizan búsquedas o acciones.",
          "Las operaciones son unidades consumidas por la ejecución de módulos; los filtros permiten evitar operaciones innecesarias.",
        ],
      },
      {
        id: "mk-l2",
        title: "Módulos: disparadores, acciones y búsquedas",
        duration: "8 min",
        summary:
          "Los módulos son los bloques de construcción del escenario. Se pueden distinguir por la tarea que realizan y por el momento en que necesitan ejecutarse.",
        keyPoints: [
          "Los disparadores (triggers) inician un escenario ante un evento, una fila nueva, una programación o una llamada recibida.",
          "Las acciones crean, actualizan o eliminan información en una aplicación.",
          "Las búsquedas consultan o recuperan información existente para usarla en módulos posteriores.",
          "Los campos de salida de un módulo pueden verse después de ejecutar el escenario con Run once.",
        ],
      },
      {
        id: "mk-l3",
        title: "Conexiones y autenticación con aplicaciones externas",
        duration: "7 min",
        summary:
          "Para que Make interactúe con otras aplicaciones debes configurar una conexión y autorizar el acceso mediante el método que admita cada servicio.",
        keyPoints: [
          "Las conexiones representan la autorización de Make para operar sobre una cuenta o servicio.",
          "Dependiendo del servicio, la autenticación puede usar OAuth, una API key o usuario y contraseña.",
          "Usa cuentas de prueba o permisos limitados durante el aprendizaje.",
          "No publiques claves, tokens o secretos en capturas, notas o escenarios compartidos.",
        ],
      },
      {
        id: "mk-l4",
        title: "Mapeo de datos y variables entre módulos",
        duration: "8 min",
        summary:
          "El mapeo permite pasar datos de la salida de un módulo a los campos de entrada del siguiente. Es una de las partes centrales para diseñar escenarios útiles.",
        keyPoints: [
          "Selecciona campos de salida disponibles en el panel de mapeo en lugar de copiar valores manualmente.",
          "Las funciones pueden transformar texto, números, fechas y listas antes de enviarlos a otro módulo.",
          "Comprueba el tipo de dato esperado: texto, número, fecha o colección.",
          "Usa datos de prueba y ejecuta una vez para validar que el mapeo produce el resultado esperado.",
        ],
        codeTitle: "Ejemplo de mapeo conceptual",
        codeLanguage: "text",
        codeSnippet: `Trigger de formulario
  -> Nombre completo
  -> Correo electrónico
  -> Área solicitada

Google Sheets / Notion
  Campo "Nombre"  <- Nombre completo
  Campo "Correo"  <- Correo electrónico
  Campo "Área"    <- Área solicitada`,
      },
      {
        id: "mk-l5",
        title: "Filtros, routers y manejo básico de errores",
        duration: "8 min",
        summary:
          "Los filtros dejan pasar únicamente datos que cumplen una condición. Los routers permiten crear varias ramas y los manejadores de errores controlan fallos de módulos.",
        keyPoints: [
          "Un filtro se ubica entre dos módulos y puede detener la ruta si la condición no se cumple.",
          "Un router divide el flujo en ramas; cada rama puede tener filtros propios.",
          "El manejo de errores permite continuar, ignorar, repetir o registrar una ejecución fallida según el caso.",
          "Un fallback o ruta alternativa puede atender datos que no cumplen ninguna condición prevista.",
        ],
      },
      {
        id: "mk-l6",
        title: "Programación, pruebas y monitoreo",
        duration: "6 min",
        summary:
          "Antes de activar un escenario automatizado, ejecuta datos de ejemplo, inspecciona cada módulo y revisa el historial para detectar errores o datos incorrectos.",
        keyPoints: [
          "Run once permite probar manualmente el flujo completo con datos de prueba.",
          "La programación activa un trigger automático según el intervalo o horario configurado.",
          "El historial de ejecuciones muestra qué módulos corrieron y qué datos procesaron.",
          "Revisa operaciones, errores y resultados de salida antes de activar el escenario para uso real.",
        ],
      },
    ],
    practiceTitle: "Mini proyecto integrador: automatización práctica",
    practiceDescription:
      "Construye un escenario que conecte un formulario o webhook, una hoja de cálculo o base de datos y un sistema de notificaciones. Debe recibir datos automáticamente, guardarlos, evaluar una condición y enviar una notificación solo cuando esa condición se cumpla.",
    practiceChecklist: [
      "Configuré un trigger desde un formulario o webhook y verificué los datos recibidos.",
      "Agregué una acción para guardar el registro en Google Sheets o Notion.",
      "Añadí un filtro condicional claro.",
      "Envié una notificación por Gmail, Slack o Discord solo cuando se cumple la condición.",
      "Ejecuté el flujo con Run once y probé al menos un caso que cumple y uno que no cumple.",
      "Revisé el historial de ejecuciones y corregí los errores encontrados.",
      "Documenté qué datos se recibieron, qué se almacenó y cuándo se envió la notificación.",
    ],
    evidencePlaceholder: "Describe tu escenario y agrega enlaces o capturas del diagrama, el resultado de una ejecución y el registro/notificación generados",
    quiz: [
      {
        id: "mk-q1",
        question: "¿Qué es un escenario en Make?",
        options: [
          "Un flujo visual de automatización compuesto por módulos conectados.",
          "Una base de datos relacional.",
          "Un editor de código.",
        ],
        correctIndex: 0,
        explanation: "Un escenario de Make es el flujo visual que conecta módulos, disparadores y acciones.",
      },
      {
        id: "mk-q2",
        question: "¿Qué función cumple un módulo disparador (trigger)?",
        options: [
          "Eliminar archivos antiguos.",
          "Iniciar la ejecución del escenario cuando ocurre un evento.",
          "Guardar contraseñas.",
        ],
        correctIndex: 1,
        explanation: "El trigger inicia el escenario ante un evento, horario o llamada recibida.",
      },
      {
        id: "mk-q3",
        question: "¿Qué es el mapeo de datos en Make?",
        options: [
          "Pasar información de la salida de un módulo a la entrada del siguiente.",
          "Diseñar la interfaz gráfica.",
          "Exportar el escenario a PDF.",
        ],
        correctIndex: 0,
        explanation: "El mapeo conecta campos de salida con campos de entrada para transportar y transformar datos.",
      },
      {
        id: "mk-q4",
        question: "¿Para qué sirve un filtro entre dos módulos?",
        options: [
          "Para aumentar la velocidad de internet.",
          "Para dejar pasar datos solo cuando cumplen una condición específica.",
          "Para duplicar aplicaciones.",
        ],
        correctIndex: 1,
        explanation: "Un filtro controla si el bundle puede continuar hacia el siguiente módulo.",
      },
      {
        id: "mk-q5",
        question: "¿Qué permite hacer un router (enrutador)?",
        options: [
          "Dividir el flujo en múltiples ramas o caminos paralelos.",
          "Apagar la cuenta.",
          "Cambiar el idioma de Make.",
        ],
        correctIndex: 0,
        explanation: "El router permite bifurcar un escenario y enviar datos por rutas independientes.",
      },
      {
        id: "mk-q6",
        question: "¿Qué es un webhook en Make?",
        options: [
          "Un enlace que recibe datos en tiempo real desde otra aplicación.",
          "Una tabla de Excel.",
          "Una plantilla de correo.",
        ],
        correctIndex: 0,
        explanation: "Un webhook recibe una llamada o evento HTTP y puede iniciar el escenario en tiempo real.",
      },
      {
        id: "mk-q7",
        question: "¿Qué es una operación en Make?",
        options: [
          "Cada acción que ejecuta un módulo al correr un escenario.",
          "Un usuario registrado.",
          "Una carpeta de archivos.",
        ],
        correctIndex: 0,
        explanation: "Las operaciones representan la ejecución de módulos y pueden afectar el consumo del plan.",
      },
      {
        id: "mk-q8",
        question: "¿Para qué sirve el botón Run once?",
        options: [
          "Para borrar el escenario.",
          "Para probar y ejecutar el escenario manualmente una sola vez.",
          "Para publicarlo en redes sociales.",
        ],
        correctIndex: 1,
        explanation: "Run once ejecuta una prueba manual y permite revisar los datos y módulos.",
      },
      {
        id: "mk-q9",
        question: "¿Qué permite hacer un manejador de errores (Error handler)?",
        options: [
          "Controlar qué sucede si un módulo falla durante la ejecución.",
          "Evitar que se usen filtros.",
          "Aumentar el límite de archivos.",
        ],
        correctIndex: 0,
        explanation: "El manejador de errores define cómo responder ante fallos de un módulo.",
      },
      {
        id: "mk-q10",
        question: "¿Qué buena práctica conviene seguir antes de activar un escenario automático?",
        options: [
          "Activarlo sin probarlo.",
          "Probarlo con datos de ejemplo y revisar la salida de cada módulo.",
          "Desconectar las cuentas.",
        ],
        correctIndex: 1,
        explanation: "Las pruebas permiten validar el mapeo, las condiciones y los resultados antes de activar el flujo.",
      },
      {
        id: "mk-q11",
        question: "¿Qué diferencia a un disparador instantáneo de uno programado?",
        options: [
          "El instantáneo responde a un evento en tiempo real y el programado consulta a intervalos.",
          "El instantáneo solo funciona con archivos PDF.",
          "El programado solo puede iniciar flujos manuales.",
        ],
        correctIndex: 0,
        explanation: "Los disparadores instantáneos reciben eventos cuando ocurren, mientras que los programados ejecutan consultas según una agenda.",
      },
      {
        id: "mk-q12",
        question: "¿Cuál es la principal función de una conexión en Make?",
        options: [
          "Autorizar a Make para acceder a una cuenta o servicio.",
          "Cambiar el diseño visual del escenario.",
          "Crear automáticamente todas las rutas del router.",
        ],
        correctIndex: 0,
        explanation: "Una conexión representa la autorización configurada para interactuar con una aplicación externa.",
      },
      {
        id: "mk-q13",
        question: "¿Qué método de autenticación puede utilizar una aplicación externa conectada a Make?",
        options: [
          "Solo contraseñas escritas en el escenario.",
          "OAuth, API key o credenciales admitidas por el servicio.",
          "Únicamente una cuenta de Google.",
        ],
        correctIndex: 1,
        explanation: "La autenticación depende de la aplicación y puede incluir OAuth, API key u otros métodos admitidos.",
      },
      {
        id: "mk-q14",
        question: "¿Qué es un bundle en Make?",
        options: [
          "Un conjunto de datos que viaja entre módulos.",
          "Una copia de seguridad completa de la cuenta.",
          "Un tipo de filtro avanzado.",
        ],
        correctIndex: 0,
        explanation: "Los bundles contienen los datos procesados y transferidos entre módulos.",
      },
      {
        id: "mk-q15",
        question: "¿Cuál es una buena razón para filtrar datos cerca del trigger?",
        options: [
          "Ahorrar operaciones al detener registros que no cumplen la regla.",
          "Evitar que Make muestre datos de salida.",
          "Reemplazar la autenticación del escenario.",
        ],
        correctIndex: 0,
        explanation: "Filtrar temprano evita procesar y consumir operaciones en datos que no son relevantes.",
      },
      {
        id: "mk-q16",
        question: "¿Qué puede hacer un módulo de búsqueda?",
        options: [
          "Consultar y recuperar información existente para usarla después.",
          "Crear una nueva cuenta de usuario.",
          "Cambiar el idioma de la interfaz.",
        ],
        correctIndex: 0,
        explanation: "Las búsquedas consultan datos existentes en aplicaciones externas para incorporarlos al flujo.",
      },
      {
        id: "mk-q17",
        question: "¿Cuál es una práctica segura al compartir escenarios?",
        options: [
          "Incluir API keys directamente en capturas para facilitar la revisión.",
          "Ocultar o eliminar claves, tokens y datos sensibles.",
          "Publicar las contraseñas de todas las conexiones.",
        ],
        correctIndex: 1,
        explanation: "Los secretos no deben aparecer en capturas, notas ni escenarios compartidos.",
      },
      {
        id: "mk-q18",
        question: "¿Para qué sirve revisar el historial de ejecuciones?",
        options: [
          "Para inspeccionar módulos ejecutados, datos procesados y posibles errores.",
          "Para borrar todas las operaciones del plan.",
          "Para desactivar automáticamente las conexiones.",
        ],
        correctIndex: 0,
        explanation: "El historial permite monitorear el flujo y diagnosticar fallos o resultados incorrectos.",
      },
      {
        id: "mk-q19",
        question: "¿Qué debe hacer un escenario que recibe datos mediante un webhook?",
        options: [
          "Procesar únicamente llamadas que provienen de sitios desconocidos.",
          "Recibir el payload, mapear sus campos y ejecutar los módulos siguientes.",
          "Convertir automáticamente el webhook en una base de datos.",
        ],
        correctIndex: 1,
        explanation: "El webhook recibe el payload y permite mapear sus datos a acciones posteriores.",
      },
      {
        id: "mk-q20",
        question: "¿Cómo conviene probar dos caminos de un filtro?",
        options: [
          "Usar datos de prueba que cumplan la condición y otros que no la cumplan.",
          "Activar el escenario sin enviar datos.",
          "Probar siempre el mismo dato repetidamente.",
        ],
        correctIndex: 0,
        explanation: "Probar casos positivos y negativos valida que el filtro deje pasar solo los datos esperados.",
      },
    ],
    resources: [
      { label: "Make: Centro de ayuda oficial", url: "https://www.make.com/en/help", type: "Documentación" },
      { label: "Make Academy", url: "https://academy.make.com/", type: "Guía" },
      { label: "Make: guía de inicio rápido", url: "https://www.make.com/en/help/scenarios/creating-a-scenario", type: "Guía" },
      { label: "Make: filtros y routers", url: "https://www.make.com/en/help/mapping/filtering", type: "Referencia" },
      { label: "Make: webhooks", url: "https://www.make.com/en/help/tools/webhooks", type: "Documentación" },
    ],
  },
  {
    id: "mod-7-n8n",
    order: 7,
    slug: "n8n",
    technology: "n8n",
    shortTitle: "n8n",
    category: "Flujos y Webhooks",
    icon: "workflow",
    accentColor: "#EA580C",
    estimatedTime: "55 min",
    whatInternLearns: "Flujos de automatización, nodos, webhooks",
    suggestedFormat: "Tutorial + primer flujo funcional",
    overview:
      "Construye automatizaciones avanzadas y auto-hospedables con n8n. Aprenderás a recibir eventos vía Webhook, transformar estructuras JSON con nodos Code/Set, conectar APIs externas con HTTP Request y devolver respuestas personalizadas.",
    objectives: [
      "Crear flujos de trabajo conectando nodos Trigger, transformación y acción.",
      "Configurar Webhooks POST/GET y probarlos con payloads JSON reales.",
      "Transformar datos usando expresiones {{ $json.campo }} y nodos IF / Switch.",
      "Consumir APIs externas mediante el nodo HTTP Request con autenticación segura.",
    ],
    lessons: [
      {
        id: "n8n-l1",
        title: "¿Qué es n8n y qué es un flujo de automatización?",
        duration: "8 min",
        summary:
          "Automatizar es lograr que las tareas repetitivas se hagan solas. Por ejemplo, cuando llega un formulario, se guarda el dato, se avisa a alguien y se actualiza una planilla, sin que nadie toque nada. n8n es una herramienta low-code para armar esas automatizaciones de forma visual: en lugar de programar todo desde cero, conectas bloques llamados nodos en un lienzo, y cada conjunto de nodos conectados forma un flujo (workflow). Puedes usar la versión en la nube o instalarla en tu propia máquina o servidor. En esta lección vamos a ver qué problema resuelve, cómo piensa un flujo y en qué se diferencia de escribir una API a mano.",
        keyPoints: [
          "Un flujo de automatización siempre responde a la misma estructura: un evento que lo dispara (trigger), uno o más pasos que procesan la información y una acción final (guardar, enviar, responder).",
          "n8n es visual y low-code: arrastras nodos, los conectas y configuras sus campos. Cuando hace falta, puedes escribir JavaScript en un nodo Code.",
          "Cada flujo se compone de nodos conectados. La información viaja de nodo en nodo, de izquierda a derecha, y cada nodo recibe lo que produjo el anterior.",
          "Tiene cientos de integraciones listas (Google Sheets, Slack, Gmail, Telegram, bases de datos) y un nodo HTTP Request para conectarte con cualquier API que no tenga integración propia.",
          "Se puede usar en n8n Cloud (hospedado, sin instalar nada) o auto-hospedado (self-hosted) con Docker o npm, donde tú controlas dónde viven tus datos.",
          "Cuándo conviene: tareas repetitivas que conectan varios servicios (notificaciones, sincronización de datos, procesamiento de formularios)",
          "Se complementa con lo que ya conoces: tu API de Express puede disparar un flujo de n8n mediante un webhook, o un flujo puede llamar a tu API con un HTTP Request.",
        ],
        codeTitle: "Anatomía de un flujo: de un evento a una acción",
        codeLanguage: "text",
        codeSnippet: `Ejemplo: avisar y registrar cada vez que alguien completa un formulario de contacto

  [Trigger]            [Procesar]            [Decidir]           [Acción]
  Webhook      ->    Edit Fields     ->       IF          ->    Google Sheets
  (llega un          (ordenar los         (¿el email es         (guarda una fila)
   formulario)        datos)               válido?)                  |
                                                |                    v
                                                +--- no --->   Respond to Webhook
                                                              
Todo flujo tiene:
  1. Un TRIGGER: lo que lo pone en marcha (un webhook, un horario, un mensaje nuevo)
  2. NODOS intermedios: transforman, filtran o consultan datos
  3. Una ACCIÓN final: lo que se quiere lograr (guardar, enviar, responder)

Los datos viajan así: cada nodo recibe lo del anterior, lo procesa y se lo pasa al siguiente.`,
      },
      {
        id: "n8n-l2",
        title: "Instalación e interfaz de n8n",
        duration: "10 min",
        summary:
          "Antes de armar flujos hay que tener n8n funcionando. Hay tres caminos: usar n8n Cloud (cuenta en la web, sin instalar), correrlo con Docker o ejecutarlo con npx. Para practicar en tu computadora, Docker es la opción más prolija porque guarda tus flujos en un volumen y no ensucia tu sistema. En esta lección vamos a levantar n8n en local, crear la cuenta de propietario y recorrer las partes de la interfaz que vas a usar todo el tiempo: el lienzo, el panel de nodos y la ejecución manual.",
        keyPoints: [
          "n8n Cloud: creas una cuenta en n8n.io y empiezas sin instalar nada. Suele ofrecer un período de prueba, así que revisa las condiciones vigentes.",
          "Con Docker: un solo comando levanta n8n en el puerto 5678. El volumen n8n_data conserva tus flujos y credenciales aunque detengas el contenedor.",
          "Con npx: npx n8n lo ejecuta sin instalar nada de forma permanente. Requiere una versión de Node compatible, que figura en la documentación oficial.",
          "La primera vez que abres http://localhost:5678, n8n te pide crear la cuenta de propietario (email y contraseña). Es una cuenta local: no se comparte con nadie.",
          "Interfaz: el lienzo (canvas) donde conectas los nodos, el botón + para agregar nodos, el botón Execute workflow para probar el flujo completo y el panel de cada nodo, donde ves los datos de entrada (Input) y salida (Output).",
          "Ejecutar un nodo individual (Execute step) permite probar el flujo paso a paso y ver exactamente qué datos produce cada uno.",
          "Cada flujo se guarda con su nombre y puede estar activo o inactivo. Solo los flujos activos responden a eventos reales; los inactivos se prueban a mano.",
        ],
        codeTitle: "Levantar n8n en local con Docker o npx",
        codeLanguage: "bash",
        codeSnippet: `# ===== Opción 1: Docker (recomendada) =====
# Crea un volumen para conservar flujos y credenciales
  > docker volume create n8n_data

# Levanta n8n en el puerto 5678
  > docker run -it --rm --name n8n -p 5678:5678 -v n8n_data:/home/node/.n8n docker.n8n.io/n8nio/n8n

# ===== Opción 2: npx (sin instalar nada de forma permanente) =====
  > npx n8n

# ===== Luego =====
  # 1. Abre http://localhost:5678 en el navegador
  # 2. Crea la cuenta de propietario (email y contraseña)
  # 3. Crea un flujo nuevo con el botón "Create workflow"

# Para detener n8n: Ctrl + C en la terminal
# (con el volumen de Docker, tus flujos siguen ahí la próxima vez)`,
      },
      {
        id: "n8n-l3",
        title: "Nodos: triggers, acciones y lógica",
        duration: "12 min",
        summary:
          "Los nodos son los bloques con los que armas cada flujo. Cada uno hace una sola cosa: recibir un evento, consultar una API, transformar datos, tomar una decisión o enviar un mensaje. Se agrupan en tres familias que conviene distinguir: los triggers, que inician el flujo, los nodos de acción, que hacen algo con un servicio, y los nodos de lógica y transformación, que controlan el camino de los datos. En esta lección vamos a ver los más usados y cómo se conectan entre sí.",
        keyPoints: [
          "Trigger: inicia el flujo. Todo flujo tiene al menos uno. Ejemplos: Webhook (llega una request HTTP), Schedule Trigger (cada cierto horario), Manual Trigger (lo ejecutas tú con un clic) y triggers de servicios (por ejemplo, un mensaje nuevo en Telegram).",
          "Nodos de acción: interactúan con un servicio externo (Gmail, Slack, Google Sheets, una base de datos) para leer, crear o modificar información.",
          "HTTP Request: permite llamar a cualquier API REST con el método, los headers y el body que necesites.",
          "Edit Fields (Set): crea o renombra campos y descarta los que sobran. Sirve para dejar los datos ordenados antes de enviarlos a otro nodo.",
          "IF: divide el flujo en dos caminos (true y false) según una condición. Switch lo hace con más de dos caminos. Merge junta dos ramas en una sola.",
          "Code: permite escribir JavaScript cuando los nodos ya hechos no alcanzan. Tiene dos modos: Run Once for All Items (procesa todos los items juntos) y Run Once for Each Item (uno por uno).",
          "Las conexiones definen el orden: un nodo solo se ejecuta cuando le llegan datos del anterior. Si una rama del IF no se activa, los nodos de esa rama no corren.",
          "Cuando conectes dos nodos, ponles nombres descriptivos (por ejemplo 'Validar email' en lugar de 'IF'). Después, al referirte a ellos en expresiones, el flujo será mucho más legible.",
        ],
      },
       {
        id: "n8n-l4",
        title: "Datos en n8n: items, JSON y expresiones",
        duration: "12 min",
        summary:
          "Lo que viaja de un nodo a otro son los datos, y entender cómo están organizados es la clave para que tus flujos funcionen. En n8n todo se representa como una lista de items, y cada item es un objeto JSON. Para usar un dato de un nodo anterior dentro de otro nodo, se escriben expresiones entre llaves dobles, con un formato que se parece mucho a JavaScript. En esta lección vamos a ver cómo se estructuran los items.",
        keyPoints: [
          "Los datos entre nodos son una lista (array) de items. Cada item contiene un objeto json con los campos reales. Aunque haya un solo dato, igual viaja dentro de una lista de un elemento.",
          "Por defecto, cada nodo se ejecuta una vez por cada item que recibe. Si llegan 5 items a un nodo, se ejecutan 5 veces.",
          "Una expresión se escribe entre dobles llaves: {{ ... }}. Dentro puedes usar JavaScript. En el panel de un campo, cambia a modo Expression para activarlas.",
          "$json representa los datos del item actual: {{ $json.email }}. Para campos anidados, usa puntos: {{ $json.usuario.nombre }}.",
          "Para leer datos de un nodo anterior, no solo del inmediato: {{ $('Nombre del nodo').item.json.campo }}. Sirve cuando necesitas un dato que se perdió en el camino.",
          "El nodo Webhook entrega los datos en cuatro grupos: body (el JSON enviado), headers, query (parámetros de la URL) y params. Por eso el título de una tarea se lee con {{ $json.body.titulo }}, no con {{ $json.titulo }}.",
          "En el panel de cada nodo puedes arrastrar un campo desde la pestaña Input hacia el campo a completar, y n8n escribe la expresión por ti.",
          "Si un campo puede no existir, usa el operador de encadenamiento opcional y un valor por defecto: {{ $json.body?.telefono ?? 'sin teléfono' }}. Evita que el flujo se detenga por un dato faltante.",
          "También hay variables útiles: $now (fecha y hora actuales), $today y $itemIndex (posición del item). Sirven, por ejemplo, para agregar una marca de tiempo a cada registro.",
        ],
        codeTitle: "Estructura de un item y expresiones habituales",
        codeLanguage: "text",
        codeSnippet: `===== Lo que entrega un nodo Webhook (un item) =====
[
  {
    "headers": { "content-type": "application/json" },
    "params": {},
    "query": { "origen": "web" },
    "body": {
      "titulo": "Preparar la clase",
      "email": "nico@example.com"
    }
  }
]
  
===== Expresiones para leer esos datos en el nodo siguiente =====
{{ $json.body.titulo }}                    -> "Preparar la clase"
{{ $json.body.email }}                     -> "nico@example.com"
{{ $json.query.origen }}                   -> "web"

===== Usar JavaScript dentro de una expresión =====
{{ $json.body.titulo.toUpperCase() }}      -> "PREPARAR LA CLASE"
{{ $json.body.titulo.length > 3 }}         -> true
{{ $json.body?.telefono ?? "sin teléfono" }}  -> "sin teléfono"

===== Leer un dato de un nodo anterior específico =====
{{ $('Webhook').item.json.body.email }}

===== Variables de fecha =====
{{ $now.toISO() }}                         -> fecha y hora actuales en formato ISO

===== Ejemplo de Edit Fields (Set) para ordenar los datos =====
Campo "titulo"     ->  {{ $json.body.titulo }}
Campo "email"      ->  {{ $json.body.email }}
Campo "creadoEn"   ->  {{ $now.toISO() }}`,
      },
      {
        id: "n8n-l5",
        title: "Conectarse a APIs: HTTP Request y credenciales",
        duration: "12 min",
        summary:
          "La mayoría de las automatizaciones útiles necesitan hablar con otros servicios. Para eso n8n ofrece nodos específicos de cada aplicación y, para todo lo demás, el nodo HTTP Request, que te permite llamar a cualquier API REST, como las que construiste con Express. Cuando una API requiere autenticarse, no escribes las claves dentro del nodo: las guardas como credenciales, que n8n almacena cifradas y reutiliza entre flujos. En esta lección vamos a configurar un HTTP Request y a manejar credenciales de forma segura.",
        keyPoints: [
          "El nodo HTTP Request se configura con los mismos elementos que ya conoces: método (GET, POST, PATCH, DELETE), URL, headers, query params y body.",
          "Para enviar JSON, activa Send Body, elige el formato JSON y completa los campos o escribe el JSON completo con expresiones.",
          "La respuesta de la API se convierte en el item de salida del nodo. Si devuelve una lista, normalmente se divide en varios items, uno por elemento.",
          "Credenciales: se crean una sola vez desde el propio nodo (o desde el menú Credentials) y se reutilizan en cualquier flujo. n8n las guarda cifradas.",
          "Nunca escribas tokens ni contraseñas directamente en un campo del flujo: quedarían visibles en el flujo y en las exportaciones. Usa siempre credenciales.",
          "Tipos de autenticación habituales en el HTTP Request: Header Auth (por ejemplo Authorization: Bearer <token>), Basic Auth y OAuth2. Es el mismo Bearer token que usaste en la API con JWT.",
          "Si la API devuelve un error (4xx o 5xx), el nodo falla y detiene el flujo por defecto. En la configuración del nodo puedes elegir continuar igual o enviar el error por otra salida.",
          "Si n8n corre en Docker y tu API en tu computadora, localhost dentro del contenedor no apunta a tu máquina. Usa host.docker.internal en lugar de localhost para llegar a tu API local.",
          "Antes de probar con datos reales, usa una API de práctica como jsonplaceholder.typicode.com: es pública y no requiere credenciales.",
        ],
      },
      {
        id: "n8n-l6",
        title: "Webhooks: recibir eventos desde afuera",
        duration: "12 min",
        summary:
          "Un webhook es una URL que tu flujo deja abierta para que otros sistemas le avisen cuando pasa algo: un formulario enviado, un pago aprobado, un commit en GitHub o una llamada desde tu propia aplicación. Es la forma más habitual de iniciar un flujo desde el exterior. Es como crear un endpoint de API sin escribir código. En esta lección vamos a ver cómo configurar el nodo Webhook, la diferencia entre la URL de prueba y la de producción y cómo responder al que llamó.",
        keyPoints: [
          "El nodo Webhook crea una URL que, al recibir una request HTTP, dispara el flujo y entrega los datos recibidos (body, headers, query y params) a los nodos siguientes.",
          "Se configura con el método HTTP (GET, POST, etc.) y un path personalizado, por ejemplo nueva-tarea. Por defecto el método es GET, así que para recibir un JSON hay que cambiarlo a POST.",
          "Cada webhook tiene dos URLs: la de prueba (/webhook-test/...) y la de producción (/webhook/...). Son distintas y es una fuente habitual de confusión.",
          "URL de prueba: solo funciona mientras el nodo está escuchando. Se activa con el botón Listen for test event, recibe una sola request y muestra los datos en el editor. Úsala para desarrollar.",
          "URL de producción: solo funciona cuando el flujo está activo (interruptor Active). Las ejecuciones aparecen en el historial de Executions, no en el lienzo.",
          "Responder al que llama: Respond controla cuándo se contesta. Immediately responde al instante con un mensaje fijo, When Last Node Finishes responde con el resultado final y Using 'Respond to Webhook' Node te permite controlar el cuerpo y el código de estado.",
          "El nodo Respond to Webhook permite devolver JSON y elegir el código de estado (200, 201, 400...), igual que hacías con res.status().json() en Express.",
          "Seguridad: un webhook público puede ser llamado por cualquiera que conozca la URL. En el nodo, la opción Authentication permite exigir Basic Auth, un header propio o JWT.",
          "Para que un servicio externo (GitHub, Stripe, un formulario) llame a tu n8n local, necesita una URL pública. Para pruebas se suelen usar túneles; para producción, un servidor con dominio propio.",
        ],
        codeTitle: "Probar un webhook con curl",
        codeLanguage: "bash",
        codeSnippet: `# ===== Configuración del nodo Webhook =====
# HTTP Method:  POST
# Path:         nueva-tarea
# Respond:      Using 'Respond to Webhook' Node
#
# URLs resultantes (n8n en local):
#   Prueba:       http://localhost:5678/webhook-test/nueva-tarea
#   Producción:   http://localhost:5678/webhook/nueva-tarea

# ===== Paso 1: probar en modo de prueba =====
# En n8n, haz clic en "Listen for test event" y luego ejecuta:
curl -X POST http://localhost:5678/webhook-test/nueva-tarea \\
  -H "Content-Type: application/json" \\
  -d '{"titulo": "Preparar la clase", "email": "nico@example.com"}'

# El editor muestra los datos recibidos:
# {
#   "headers": { ... },
#   "params": {},
#   "query": {},
#   "body": { "titulo": "Preparar la clase", "email": "nico@example.com" }
# }

# ===== Paso 2: probar en producción =====
# 1. Activa el flujo con el interruptor "Active"
# 2. Usa la URL /webhook/ (sin "-test"):
curl -X POST http://localhost:5678/webhook/nueva-tarea \\
  -H "Content-Type: application/json" \\
  -d '{"titulo": "Preparar la clase", "email": "nico@example.com"}'

# ===== Nodo "Respond to Webhook" =====
# Respond With:   JSON
# Response Body:  { "ok": true, "mensaje": "Tarea recibida" }
# Options -> Response Code:  201

# ===== Llamar a un webhook desde tu API de Express =====
# await fetch("http://localhost:5678/webhook/nueva-tarea", {
#   method: "POST",
#   headers: { "Content-Type": "application/json" },
#   body: JSON.stringify({ titulo: "Nueva tarea", email: "nico@example.com" }),
# });`,
      },
      {
        id: "n8n-l7",
        title: "Tu primer flujo funcional",
        duration: "15 min",
        summary:
          "Ahora juntamos todo lo anterior en un flujo completo que funciona de punta a punta: recibe una tarea por webhook, valida los datos, la envía a una API y le responde al que llamó. El flujo tiene un trigger, un nodo de ordenamiento de datos, una decisión con dos caminos, una llamada a una API y dos respuestas posibles (éxito y error). Lo vamos a armar paso a paso y a probarlo con curl, primero con la URL de prueba y después con el flujo activado.",
        keyPoints: [
          "Objetivo del flujo: recibir un POST con un título, validarlo, crear la tarea en una API y responder con el resultado. Si el título es inválido, responder 400 sin llamar a la API.",
          "Estructura: Webhook -> IF -> (true) HTTP Request -> Respond to Webhook (201) y (false) Respond to Webhook (400).",
          "Primero construye y prueba cada nodo por separado con Execute step. Es mucho más fácil encontrar un error cuando sabes qué nodo lo produce.",
          "El IF valida que el título exista y tenga al menos 3 caracteres, el mismo criterio que usabas en el middleware de validación de Express.",
          "El HTTP Request usa el título del webhook mediante la expresión {{ $json.body.titulo }}.",
          "Al HTTP Request llega lo que salió del IF, y la respuesta de la API reemplaza esos datos. Si después necesitas algo que venía del webhook, léelo con {{ $('Webhook').item.json.body.email }}.",
          "Cada rama del IF necesita su propio nodo Respond to Webhook: uno con código 201 y los datos de la tarea creada, y otro con código 400 y un mensaje de error.",
          "Antes de activar el flujo, pruébalo con la URL de prueba. Cuando funcione, activa el interruptor Active y repite la prueba con la URL de producción.",
          "Siguiente nivel: agrega un nodo después de crear la tarea para avisar por email o por Telegram, o guarda el registro en Google Sheets.",
        ],
        codeTitle: "Primer flujo: recibir, validar, crear y responder",
        codeLanguage: "text",
        codeSnippet: `===== El flujo completo =====

  Webhook  ->  IF (título válido)  --true-->   HTTP Request  ->  Respond 201
                    |
                    +-------------false-->   Respond 400

===== Nodo 1: Webhook =====
HTTP Method:  POST
Path:         nueva-tarea
Respond:      Using 'Respond to Webhook' Node

===== Nodo 2: IF  (renómbralo "Título válido") =====
Condición 1 (todas deben cumplirse, operador AND):
  Valor 1:  {{ $json.body.titulo }}      Operador: String -> is not empty
  Valor 2:  {{ $json.body.titulo.length }}   Operador: Number -> is greater than or equal to   Valor: 3

===== Nodo 3 (rama true): HTTP Request  (renómbralo "Crear tarea") =====
Method:  POST
URL:     https://jsonplaceholder.typicode.com/todos
Send Body: activado   |   Body Content Type: JSON
JSON Body:
{
  "title": "{{ $('Webhook').item.json.body.titulo }}",
  "completed": false,
  "userId": 1
}

===== Nodo 4 (después de Crear tarea): Respond to Webhook =====
Respond With:  JSON
Response Body:
{
  "ok": true,
  "tarea": {{ JSON.stringify($json) }}
}
Options -> Response Code: 201

===== Nodo 5 (rama false del IF): Respond to Webhook =====
Respond With:  JSON
Response Body:
{
  "ok": false,
  "error": "El título es obligatorio y debe tener al menos 3 caracteres"
}
Options -> Response Code: 400

===== Pruebas con curl (después de "Listen for test event") =====

# Caso válido -> responde 201 con la tarea creada
curl -i -X POST http://localhost:5678/webhook-test/nueva-tarea \\
  -H "Content-Type: application/json" \\
  -d '{"titulo": "Preparar la clase"}'

# Caso inválido -> responde 400
curl -i -X POST http://localhost:5678/webhook-test/nueva-tarea \\
  -H "Content-Type: application/json" \\
  -d '{"titulo": "ab"}'

# Para producción: activa el flujo y cambia /webhook-test/ por /webhook/`,
      },
    ],
        practiceTitle: "Reto: tu primer flujo funcional en n8n",
    practiceDescription:
      "Arma en n8n un flujo que reciba una tarea por webhook (POST /webhook/reto-tareas con los campos titulo y prioridad), la valide y la cree en una API. El IF debe exigir un título de al menos 3 caracteres y una prioridad válida (alta, media o baja). Si los datos son válidos, usa Edit Fields para ordenar los campos y agregar creadoEn con la fecha actual, crea la tarea con un HTTP Request a https://jsonplaceholder.typicode.com/todos y responde 201 con un JSON que incluya la tarea creada. Si no son válidos, responde 400 con un mensaje de error, sin llamar a la API. Activa el flujo y pruébalo con curl contra la URL de producción, con un caso válido y uno inválido.",
    practiceChecklist: [
      "Configura el nodo Webhook con método POST, el path reto-tareas y la opción Respond to Webhook.",
      "Valida con un IF que el título tenga al menos 3 caracteres y que la prioridad sea alta, media o baja.",
      "Usa Edit Fields para dejar titulo, prioridad y creadoEn (con $now) antes de llamar a la API.",
      "Crea la tarea con un HTTP Request (POST con body JSON) leyendo los datos con expresiones como {{ $json.body.titulo }}.",
      "Responda 201 con la tarea creada en la rama válida y 400 con un mensaje de error en la rama inválida.",
      "Activa el flujo y prueba con curl la URL /webhook/ (producción) con un caso válido y uno inválido.",
      "Revisa la pestaña Executions y comprueba que las dos ejecuciones aparecen con el resultado esperado.",
    ],
    evidencePlaceholder: "Enlace a archivo JSON exportado del flujo n8n o captura de ejecución",
    quiz: [
            {
        id: "n8n-q1",
        question: "¿Qué es n8n?",
        options: [
          "Un framework de JavaScript para programar servidores HTTP.",
          "Una herramienta low-code para automatizar tareas conectando nodos en un flujo visual.",
          "Una base de datos para guardar los datos de las automatizaciones.",
        ],
        correctIndex: 1,
        explanation: "n8n permite armar automatizaciones arrastrando y conectando nodos en un lienzo. Cuando hace falta, también admite código JavaScript en un nodo Code.",
      },
      {
        id: "n8n-q2",
        question: "¿Qué estructura tiene todo flujo de automatización?",
        options: [
          "Un trigger que lo inicia, nodos intermedios que procesan los datos y una acción final.",
          "Un servidor propio, una base de datos y un frontend.",
          "Solo un bloque de código JavaScript que hace todo.",
        ],
        correctIndex: 0,
        explanation: "Un evento dispara el flujo (trigger), los nodos intermedios transforman o deciden, y la acción final guarda, envía o responde.",
      },
      {
        id: "n8n-q3",
        question: "Tu aplicación necesita una regla de negocio compleja y crítica, como calcular permisos y cobros. ¿Dónde conviene implementarla?",
        options: [
          "En un flujo de n8n con muchos nodos IF encadenados.",
          "En un nodo Code gigante dentro de un flujo de n8n.",
          "En tu propio backend, y usar n8n para las tareas que conectan servicios, como avisos o sincronizaciones.",
        ],
        correctIndex: 2,
        explanation: "n8n brilla en tareas repetitivas que conectan servicios. La lógica compleja y crítica de una aplicación sigue siendo mejor programarla y probarla en tu propio backend.",
      },
      {
        id: "n8n-q4",
        question: "Quieres probar n8n sin instalar ni ejecutar nada en tu computadora. ¿Qué opción eliges?",
        options: [
          "Docker, porque no hace falta instalar nada más.",
          "npx n8n, porque no deja nada instalado.",
          "n8n Cloud, creando una cuenta en la web.",
        ],
        correctIndex: 2,
        explanation: "n8n Cloud es la versión hospedada. Docker y npx corren en tu máquina: npx, además, requiere una versión de Node compatible.",
      },
      {
        id: "n8n-q5",
        question: "Levantaste n8n con Docker, creaste varios flujos y detuviste el contenedor. Al volver a iniciarlo, tus flujos desaparecieron. ¿Qué te faltó?",
        options: [
          "Montar un volumen (por ejemplo -v n8n_data:/home/node/.n8n) para conservar los datos.",
          "Cambiar el puerto 5678 por otro.",
          "Activar el interruptor Active en cada flujo.",
        ],
        correctIndex: 0,
        explanation: "Sin un volumen, los datos viven dentro del contenedor y se pierden al eliminarlo. El volumen conserva flujos y credenciales entre reinicios.",
      },
      {
        id: "n8n-q6",
        question: "Quieres que un flujo se ejecute automáticamente todos los días a las 9:00. ¿Qué nodo trigger usas?",
        options: [
          "Webhook.",
          "Schedule Trigger.",
          "IF.",
        ],
        correctIndex: 1,
        explanation: "Schedule Trigger inicia el flujo en los horarios que definas. Webhook espera una request externa e IF no es un trigger, sino un nodo de lógica.",
      },
      {
        id: "n8n-q7",
        question: "Clasificas tareas como urgente, normal o baja y quieres un camino distinto para cada una. ¿Qué nodo corresponde?",
        options: [
          "IF, porque permite crear todas las ramas que necesites.",
          "Merge, porque separa los datos en varias salidas.",
          "Switch, porque permite más de dos caminos.",
        ],
        correctIndex: 2,
        explanation: "IF divide el flujo en dos caminos (true y false). Switch lo hace con varios. Merge hace lo contrario: junta ramas en una sola.",
      },
      {
        id: "n8n-q8",
        question: "¿Cuándo conviene usar el nodo Code?",
        options: [
          "Cuando los nodos nativos no alcanzan para una transformación y necesitas escribir JavaScript.",
          "Siempre, como primera opción, porque es más rápido que los demás.",
          "Para guardar contraseñas y tokens de forma segura.",
        ],
        correctIndex: 0,
        explanation: "Conviene usar primero los nodos nativos, que son más fáciles de leer para todo el equipo. El Code es para lo que no se pueda resolver de otra forma. Los secretos van en credenciales.",
      },
      {
        id: "n8n-q9",
        question: "¿Cómo viajan los datos de un nodo al siguiente en n8n?",
        options: [
          "Como una lista de items, donde cada item contiene un objeto json con los campos.",
          "Como un único texto plano.",
          "Como archivos CSV temporales.",
        ],
        correctIndex: 0,
        explanation: "Todo se representa como una lista de items. Por defecto, cada nodo se ejecuta una vez por cada item que recibe.",
      },
      {
        id: "n8n-q10",
        question: "Un nodo Webhook recibe un POST con el body {\"titulo\": \"Preparar la clase\"}. ¿Qué expresión lees en el nodo siguiente para obtener el título?",
        options: [
          "{{ $json.titulo }}",
          "{{ $json.query.titulo }}",
          "{{ $json.body.titulo }}",
        ],
        correctIndex: 2,
        explanation: "El nodo Webhook entrega los datos en cuatro grupos: body, headers, query y params. El JSON enviado está dentro de body.",
      },
      {
        id: "n8n-q11",
        question: "Estás en un nodo lejano del flujo y necesitas el email que llegó en el nodo Webhook. ¿Qué expresión usas?",
        options: [
          "{{ $json.Webhook.email }}",
          "{{ $('Webhook').item.json.body.email }}",
          "{{ $now.email }}",
        ],
        correctIndex: 1,
        explanation: "$('Nombre del nodo') permite leer los datos de cualquier nodo anterior, no solo del inmediato. Por eso conviene ponerles nombres claros.",
      },
      {
        id: "n8n-q12",
        question: "Tu HTTP Request llama a una API que exige un token Bearer. ¿Cómo lo configuras de forma segura?",
        options: [
          "Escribiendo el token directamente en el campo del header, dentro del flujo.",
          "Guardándolo en una credencial (por ejemplo Header Auth) y seleccionándola en el nodo.",
          "Incluyéndolo en el nombre del nodo para no olvidarlo.",
        ],
        correctIndex: 1,
        explanation: "Las credenciales se guardan cifradas y se reutilizan entre flujos. Un token escrito en el flujo queda visible, incluso al exportarlo.",
      },
      {
        id: "n8n-q13",
        question: "n8n corre en Docker y tu API de Express corre en tu computadora, en el puerto 4000. Tu HTTP Request a http://localhost:4000 falla. ¿Qué haces?",
        options: [
          "Usar http://host.docker.internal:4000 en lugar de localhost.",
          "Cambiar el método de la request de GET a POST.",
          "Desactivar el flujo y volver a activarlo.",
        ],
        correctIndex: 0,
        explanation: "Dentro del contenedor, localhost apunta al propio contenedor y no a tu computadora. host.docker.internal permite llegar a tu máquina (en Linux hay que agregar un parámetro extra al docker run).",
      },
      {
        id: "n8n-q14",
        question: "¿Para qué sirve el nodo HTTP Request?",
        options: [
          "Solo para llamar a APIs hechas con Express.",
          "Para recibir requests de otros sistemas e iniciar el flujo.",
          "Para llamar a cualquier API REST que no tenga un nodo específico, indicando método, URL, headers y body.",
        ],
        correctIndex: 2,
        explanation: "Es el nodo comodín para conectarte con cualquier API. Recibir requests externas es tarea del nodo Webhook.",
      },
      {
        id: "n8n-q15",
        question: "Estás en el editor con el nodo Webhook en modo Listen for test event, pero tu curl a /webhook/nueva-tarea no dispara nada. ¿Cuál es la causa?",
        options: [
          "El verbo del curl debe ser DELETE para el modo de prueba.",
          "Hay que reiniciar n8n para que escuche.",
          "En modo de prueba la URL es /webhook-test/...; la URL /webhook/... solo funciona con el flujo activo.",
        ],
        correctIndex: 2,
        explanation: "Cada webhook tiene dos URLs distintas. La de prueba funciona mientras el nodo escucha y la de producción solo cuando el flujo está activo.",
      },
      {
        id: "n8n-q16",
        question: "Creaste un webhook y tu aplicación le envía un POST con JSON, pero el webhook no responde. Todo lo demás parece correcto. ¿Qué revisas primero?",
        options: [
          "El color y la posición del nodo en el lienzo.",
          "El método HTTP configurado en el nodo, que por defecto es GET.",
          "Que el nombre del flujo coincida con el path.",
        ],
        correctIndex: 1,
        explanation: "El nodo Webhook viene configurado con GET por defecto. Para recibir un POST con JSON hay que cambiar el método.",
      },
      {
        id: "n8n-q17",
        question: "Quieres que tu webhook devuelva un JSON propio con código 201. ¿Cómo lo configuras?",
        options: [
          "En el nodo Webhook eliges Respond: Using 'Respond to Webhook' Node y agregas ese nodo con Response Code 201.",
          "Con la opción Respond: Immediately, que permite elegir el código de estado.",
          "No es posible: n8n siempre responde 200.",
        ],
        correctIndex: 0,
        explanation: "El nodo Respond to Webhook permite elegir el cuerpo y el código de estado, igual que res.status(201).json() en Express.",
      },
      {
        id: "n8n-q18",
        question: "Tu webhook es público y no quieres que cualquiera con la URL pueda llamarlo. ¿Qué haces?",
        options: [
          "Confiar en que nadie va a descubrir la URL.",
          "Cambiar el método a GET, que es más seguro.",
          "Configurar la opción Authentication del nodo (Basic Auth, header propio o JWT).",
        ],
        correctIndex: 2,
        explanation: "Un webhook sin autenticación puede ser llamado por cualquiera que conozca la URL. El nodo ofrece varios tipos de autenticación para exigir credenciales.",
      },
      {
        id: "n8n-q19",
        question: "En el primer flujo (Webhook -> IF -> HTTP Request -> Respond), alguien envía el título \"ab\". ¿Qué debe ocurrir?",
        options: [
          "El flujo llama igual a la API y devuelve 201.",
          "El flujo sigue por la rama false del IF y responde 400 sin llamar a la API.",
          "El flujo falla con un error 500 en el Webhook.",
        ],
        correctIndex: 1,
        explanation: "El IF exige un título con al menos 3 caracteres. Si no se cumple, la rama false responde con un 400 antes de llegar al HTTP Request.",
      },
      {
        id: "n8n-q20",
        question: "Después del HTTP Request que crea la tarea necesitas el email que venía en el webhook. ¿Cómo lo obtienes?",
        options: [
          "Con {{ $('Webhook').item.json.body.email }}, porque la respuesta de la API reemplazó los datos anteriores.",
          "Con {{ $json.body.email }}, porque los datos del webhook se conservan siempre.",
          "Volviendo a llamar al webhook desde el nodo.",
        ],
        correctIndex: 0,
        explanation: "La salida del HTTP Request es la respuesta de la API, así que $json ya no tiene el body original. Para recuperar datos anteriores se usa $('Nombre del nodo').",
      },
    ],
    resources: [
      { label: "Documentación oficial de n8n", url: "https://docs.n8n.io/", type: "Documentación" },
      { label: "Guía de Webhooks en n8n", url: "https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.webhook/", type: "Guía" },
    ],
  },
  {
    id: "mod-8-ia-gemini",
    order: 8,
    slug: "ia-gemini-studio",
    technology: "Inteligencia Artificial (Gemini Studio)",
    shortTitle: "IA (Gemini Studio)",
    category: "Inteligencia Artificial",
    icon: "auto_awesome",
    accentColor: "#D97706",
    estimatedTime: "75 min",
    whatInternLearns: "Prompting, integración de IA en proyectos, buenas prácticas",
    suggestedFormat: "Tutorial + ejercicio de integración",
    overview:
      "Aprende a usar Gemini desde Google AI Studio para escribir prompts efectivos, prototipar ideas e integrar IA en tus proyectos de forma segura. Dominarás el ciclo completo: diseñar un prompt, probarlo en AI Studio, convertirlo en código con la API de Gemini desde un Route Handler de Next.js y aplicar buenas prácticas de seguridad, validación y privacidad de datos.",
    objectives: [
      "Explicar qué es un modelo de IA generativa y cuáles son sus capacidades y límites.",
      "Diseñar prompts claros con rol, contexto, restricciones, formato de salida y ejemplos.",
      "Probar y ajustar prompts en Google AI Studio (instrucciones de sistema, temperatura, salida en JSON).",
      "Integrar la API de Gemini desde el servidor, protegiendo la API key y validando la respuesta.",
      "Aplicar buenas prácticas: verificación de resultados, privacidad de datos y manejo de errores.",
    ],
    lessons: [
      {
        id: "ai-l1",
        title: "¿Qué es la IA generativa y qué es Gemini?",
        duration: "6 min",
        summary:
          "La IA generativa es un tipo de inteligencia artificial que produce contenido nuevo (texto, código, imágenes, audio) a partir de una instrucción que tú escribes, llamada prompt. Gemini es la familia de modelos de Google, y varios de sus modelos son multimodales: pueden trabajar con texto, imágenes, audio, video y documentos. Un modelo no sabe cosas como una persona: predice la respuesta más probable según los patrones que aprendió. Por eso puede ser muy útil y, a la vez, equivocarse con total seguridad.",
        keyPoints: [
          "Sirve para ACELERAR tareas repetitivas: resumir, redactar, clasificar, traducir, explicar errores o código.",
          "Actúa como ASISTENTE, no como fuente de verdad. Siempre hay que revisar lo que produce.",
          "Puede equivocarse o inventar datos (alucinaciones) y no conoce el contexto interno de tu empresa a menos que se lo des.",
          "TIP: en tu pasantía úsala para aprender más rápido (pídele que te explique un error o un concepto), no para entregar su respuesta sin entenderla.",
        ],
      },
      {
        id: "ai-l2",
        title: "Conociendo Google AI Studio",
        duration: "8 min",
        summary:
          "Google AI Studio es la herramienta web de Google para experimentar con Gemini sin escribir código y para obtener tu API key. Se entra con una cuenta de Google en aistudio.google.com. Antes de pasar a código, el flujo habitual es prototipar el prompt ahí, ajustarlo con varios ejemplos y recién entonces llevarlo a tu proyecto.",
        keyPoints: [
          "Prompt / Chat: espacio para conversar con el modelo y probar prompts, con un panel lateral para elegir el modelo y ajustar parámetros.",
          "System instructions: campo para escribir las reglas permanentes del modelo (rol, tono, restricciones). Se mantienen durante toda la sesión.",
          "Temperatura: controla qué tan predecible o creativa es la respuesta.",
          "Salida estructurada: permite pedir que la respuesta salga como JSON para que tu código la pueda leer.",
          "Get code: genera un punto de partida en código con la configuración que probaste.",
          "Get API key: crea la clave que te permite usar Gemini desde tu proyecto. Trátala como una contraseña.",
          "Build: modo para crear prototipos de aplicaciones a partir de una descripción en lenguaje natural. Es ideal para validar ideas rápido, pero para tus entregables en el equipo seguirás el flujo de código que vemos en este módulo.",
          "IMPORTANTE: los nombres de los modelos, los límites del nivel gratuito y las opciones del menú cambian con frecuencia. Confirma siempre en el selector de modelos de AI Studio y en la documentación oficial (ai.google.dev) cuál es el modelo vigente.",
          "Confirma con tu mentor qué cuenta debes usar (personal o de la empresa) y qué datos puedes ingresar, porque las políticas de privacidad cambian según el tipo de cuenta y plan.",
        ],
      },
      {
        id: "ai-l3",
        title: "Términos importantes de IA",
        duration: "8 min",
        summary:
          "A continuación, vamos a repasar la terminología que vas a escuchar todo el tiempo cuando trabajes con modelos de IA.",
        keyPoints: [
          "Prompt: la instrucción o pregunta que le das al modelo.",
          "Token: unidad en que el modelo divide el texto (una palabra o parte de ella). Se usa para medir el tamaño de la entrada y la salida, y suele determinar el costo y los límites.",
          "Ventana de contexto: cantidad máxima de texto (en tokens) que el modelo puede considerar a la vez.",
          "System instructions: reglas permanentes que definen el rol, el tono y las restricciones del modelo.",
          "Few-shot: incluir uno o varios ejemplos de entrada y salida dentro del prompt para mostrar el resultado esperado.",
          "Temperatura: parámetro de variabilidad. Valores bajos dan respuestas más predecibles; valores altos, más creativas.",
          "Alucinación: respuesta inventada pero que suena convincente.",
          "Salida estructurada: pedir que la respuesta siga un formato fijo, por ejemplo JSON, para que un programa pueda procesarla.",
          "Function calling: permite que el modelo solicite ejecutar funciones de tu código (consultar una base de datos, llamar a una API) y use el resultado.",
          "API key: clave secreta que identifica a tu proyecto ante la API. Nunca se comparte ni se sube a Git.",
          "SDK: librería oficial que simplifica llamar a la API desde un lenguaje, por ejemplo @google/genai para JavaScript y TypeScript.",
        ],
      },
      {
        id: "ai-l4",
        title: "Anatomía de un buen prompt",
        duration: "8 min",
        summary:
          "Un prompt efectivo le da al modelo toda la información que necesita para no tener que adivinar. Una estructura sencilla y confiable tiene cuatro pilares: rol, tarea, contexto con restricciones y formato de salida. Mientras más específico seas, más consistente será el resultado.",
        keyPoints: [
          "Rol: quién debe ser el modelo (por ejemplo, un mentor técnico para pasantes sin experiencia).",
          "Tarea: qué debe hacer, en una instrucción concreta. Si es compleja, divídela en pasos.",
          "Contexto y restricciones: los datos sobre los que trabaja, y qué sí y qué no (longitud, tono, qué evitar).",
          "Formato de salida: lista, tabla, JSON, número de párrafos. No dejes que el modelo adivine la estructura.",
          "Evita instrucciones contradictorias o redundantes: revisa que ninguna parte del prompt contradiga a otra.",
          "Itera: cambia una sola cosa a la vez y compara resultados. Un buen prompt casi nunca sale a la primera.",
        ],
        codeTitle: "De un prompt débil a un prompt estructurado",
        codeLanguage: "text",
        codeSnippet: `PROMPT DÉBIL
Explícame qué es una rama en Git.

PROMPT MEJORADO
Rol: Eres un mentor técnico que explica a pasantes sin experiencia.
Tarea: Explica qué es una rama (branch) en Git.
Contexto: La persona ya sabe qué es un commit, pero nunca ha trabajado en equipo.
Restricciones: Máximo 120 palabras. Sin jerga innecesaria. Usa una analogía cotidiana.
Formato de salida: Un párrafo y, debajo, un bloque con un comando de ejemplo.

POR QUÉ FUNCIONA MEJOR
- El rol fija el tono y el nivel de la explicación.
- El contexto evita que explique lo que ya sabe.
- Las restricciones controlan la longitud y el estilo.
- El formato de salida hace la respuesta predecible.`,
      },
      {
        id: "ai-l5",
        title: "Técnicas de prompting que debes dominar",
        duration: "8 min",
        summary:
          "Además de la estructura básica, existen técnicas que mejoran mucho los resultados. Las más útiles para empezar son las instrucciones de sistema, los ejemplos (few-shot), dividir tareas complejas y ajustar la temperatura según el tipo de tarea.",
        keyPoints: [
          "System instructions para lo fijo, mensaje del usuario para lo variable: así separas las reglas del dato que cambia en cada llamada.",
          "Few-shot: uno o dos ejemplos de entrada y salida suelen mejorar el formato más que agregar más texto de instrucciones. Procura que los ejemplos sean coherentes con las instrucciones.",
          "Divide las tareas complejas en pasos: primero resume, luego clasifica, luego redacta. Cada paso es más fácil de probar y corregir.",
          "Temperatura baja (cerca de 0.1 a 0.3) para tareas deterministas como clasificar, extraer datos o revisar código. Más alta para lluvia de ideas o textos creativos.",
          "Pide razonamiento solo cuando haga falta (problemas de lógica o cálculo). Para tareas simples no es necesario.",
          "Pide que no invente: añadir «si no tienes la información, indícalo» reduce las alucinaciones.",
          "Si tu programa va a leer la respuesta, usa la salida estructurada de la API (JSON) en lugar de confiar solo en que el modelo «escriba JSON».",
          "Guarda tus mejores prompts en el repositorio, versionados con Git, igual que el código.",
        ],
        codeTitle: "System instructions y un ejemplo few-shot",
        codeLanguage: "text",
        codeSnippet: `# SYSTEM INSTRUCTIONS (reglas fijas)
Eres un revisor técnico que ayuda a pasantes.
Recibirás la descripción de un entregable y debes devolver un JSON con las claves
resumen (texto), fortalezas (lista) y mejoras (lista).
No inventes información que no esté en el texto. Si falta información, indícalo en mejoras.
Tono respetuoso y constructivo.

# EJEMPLO (few-shot) incluido en el prompt
Entrada:
"Creé un repositorio con README y abrí un Pull Request, pero no escribí descripción."

Salida esperada:
{
  "resumen": "El pasante creó el repositorio y abrió un PR.",
  "fortalezas": ["Repositorio con README", "Uso de Pull Request"],
  "mejoras": ["Agregar una descripción al PR explicando qué cambió y por qué"]
}

# ENTRADA REAL (cambia en cada llamada)
"Construí una API con Express con las rutas GET y POST de tareas..."`,
      },
      {
        id: "ai-l6",
        title: "Llamar a Gemini desde código con el SDK",
        duration: "10 min",
        summary:
          "Cuando tu prompt ya funciona en AI Studio, el siguiente paso es llamarlo desde tu proyecto. Google ofrece un SDK oficial para JavaScript y TypeScript, @google/genai, que simplifica la llamada. Necesitas tres cosas: la API key, el identificador del modelo y tu prompt con su configuración. Esta lección usa la forma clásica de llamada (generateContent), que sigue soportada. Para proyectos nuevos Google también promueve su Interactions API, así que consulta en la documentación oficial cuál es la recomendada al momento de empezar.",
        keyPoints: [
          "Instala el SDK con npm install @google/genai y guarda la clave en una variable de entorno (GEMINI_API_KEY). Nunca la escribas en el código.",
          "Guarda también el modelo en una variable (GEMINI_MODEL). Los modelos cambian con frecuencia y así actualizarlo no requiere tocar el código. Copia el identificador vigente desde AI Studio.",
          "El método ai.models.generateContent recibe el modelo, el contenido (contents) y una configuración (config).",
          "En config defines las instrucciones de sistema (systemInstruction), la temperatura y el límite de tokens de salida (maxOutputTokens).",
          "Para obtener JSON, agrega responseMimeType: 'application/json' en la configuración. Aun así, valida el resultado: el formato mejora, pero no garantiza que el contenido sea correcto.",
          "El texto de la respuesta está en response.text. Puede venir vacío o bloqueado, así que maneja ese caso.",
          "La llamada es asíncrona (await) y puede fallar por red, límite de uso o contenido bloqueado. Envuélvela en try/catch.",
          "El botón Get code de AI Studio genera un punto de partida con la configuración que probaste. Revísalo y adáptalo a tu proyecto.",
        ],
        codeTitle: "Primera llamada a Gemini con @google/genai",
        codeLanguage: "ts",
        codeSnippet: `// ===== En la terminal =====
// npm install @google/genai

// ===== .env.local (NO se sube a Git) =====
// GEMINI_API_KEY=tu_clave_aqui
// GEMINI_MODEL=ID-DEL-MODELO   (cópialo del selector de modelos de AI Studio)

// ===== src/lib/gemini.ts =====
import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY;
const modelo = process.env.GEMINI_MODEL;

if (!apiKey || !modelo) {
  throw new Error("Faltan GEMINI_API_KEY o GEMINI_MODEL en las variables de entorno");
}

const MODELO: string = modelo; // ya validado: ahora TypeScript sabe que es un string
const ai = new GoogleGenAI({ apiKey });

export async function generarTexto(entrada: string, instrucciones: string): Promise<string> {
  const response = await ai.models.generateContent({
    model: MODELO,
    contents: entrada,
    config: {
      systemInstruction: instrucciones,
      temperature: 0.3,       // baja: respuestas más predecibles
      maxOutputTokens: 500,   // limita la longitud (y el costo)
    },
  });

  return response.text ?? "";
}

// ===== Uso =====
// const texto = await generarTexto(
//   "Explica qué es un Pull Request en 3 líneas.",
//   "Eres un mentor técnico para pasantes sin experiencia."
// );`,
      },
      {
        id: "ai-l7",
        title: "Integración en Next.js: un Route Handler seguro",
        duration: "15 min",
        summary:
          "Ahora conectamos todo con el stack del equipo. Cualquier cosa que viva en el navegador es visible para quien lo abra, así que la llamada a Gemini siempre debe hacerse desde el servidor. En Next.js lo resolvemos con un Route Handler: un endpoint (por ejemplo /api/feedback-ai) que recibe la petición del frontend, valida la entrada con Zod, llama a Gemini con la clave guardada en el servidor, valida la respuesta del modelo y devuelve un resultado limpio. Es el mismo patrón de validación en el borde que viste en Express.",
        keyPoints: [
          "Nunca uses el prefijo NEXT_PUBLIC_ con la API key: ese prefijo expone la variable al navegador.",
          "El Route Handler vive en src/app/api/feedback-ai/route.ts y exporta una función POST que recibe un Request.",
          "Valida la entrada antes de llamar al modelo: tipo, longitud mínima y máxima. Así evitas gastar cuota con peticiones inválidas o enormes.",
          "Trata la respuesta de la IA como dato no confiable: conviértela con JSON.parse dentro de un try/catch y valídala con un esquema Zod antes de enviarla al frontend.",
          "Si falla Gemini, registra el error en el servidor con console.error y responde un mensaje genérico con un código adecuado (502). No expongas el error interno ni el stack.",
          "En el proyecto real, verifica la sesión del usuario (por ejemplo con Supabase Auth) antes de llamar al modelo, para que nadie ajeno gaste tu cuota. Considera también un límite de peticiones por usuario.",
          "El frontend solo llama a tu endpoint con fetch('/api/feedback-ai', ...). Nunca sabe nada de Gemini ni de la clave.",
          "Si guardas el resultado en la tabla feedback_ai, hazlo desde el servidor y con las políticas RLS que viste en el módulo de Supabase.",
        ],
        codeTitle: "Route Handler con validación de entrada y salida",
        codeLanguage: "ts",
        codeSnippet: `// src/app/api/feedback-ai/route.ts
import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";

const entradaSchema = z.object({
  entregable: z.string().min(20, "Describe tu entregable con más detalle").max(4000),
});

const salidaSchema = z.object({
  resumen: z.string(),
  fortalezas: z.array(z.string()),
  mejoras: z.array(z.string()),
});

const INSTRUCCIONES =
  "Eres un revisor técnico que ayuda a pasantes. " +
  "Devuelve solo un JSON con las claves resumen (texto), fortalezas (lista) y mejoras (lista). " +
  "No inventes información que no esté en el texto. Tono respetuoso y constructivo.";

export async function POST(request: Request) {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL;

  if (!apiKey || !model) {
    return NextResponse.json({ error: "Servicio de IA no configurado" }, { status: 500 });
  }

  // 1. Validar la entrada (en producción, verifica antes la sesión del usuario)
  const cuerpo = await request.json().catch(() => null);
  const entrada = entradaSchema.safeParse(cuerpo);

  if (!entrada.success) {
    return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  }

  try {
    // 2. Llamar a Gemini desde el servidor
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model,
      contents: entrada.data.entregable,
      config: {
        systemInstruction: INSTRUCCIONES,
        temperature: 0.3,
        maxOutputTokens: 800,
        responseMimeType: "application/json",
      },
    });

    // 3. Validar la salida: la IA es una sugerencia, no una garantía
    const crudo: unknown = JSON.parse(response.text ?? "");
    const salida = salidaSchema.safeParse(crudo);

    if (!salida.success) {
      return NextResponse.json({ error: "Respuesta de IA no válida" }, { status: 502 });
    }

    return NextResponse.json(salida.data);
  } catch (error) {
    console.error("Error al llamar a Gemini:", error); // detalle solo en el servidor
    return NextResponse.json({ error: "No se pudo generar el feedback" }, { status: 502 });
  }
}

// ===== Desde el frontend (Client Component) =====
// const res = await fetch("/api/feedback-ai", {
//   method: "POST",
//   headers: { "Content-Type": "application/json" },
//   body: JSON.stringify({ entregable: texto }),
// });
// const datos = await res.json();`,
      },
      {
        id: "ai-l8",
        title: "Buenas prácticas y uso responsable de la IA",
        duration: "10 min",
        summary:
          "Integrar IA no es solo que funcione: también tiene que ser segura, confiable y responsable. Estas prácticas te ayudan a proteger la clave, los datos de las personas y la calidad de lo que entregas. Aplican igual si pruebas un prompt en AI Studio que si lo tienes en producción.",
        keyPoints: [
          "Protege tu API key: variable de entorno, archivo .env en el .gitignore y nunca en el código ni en el frontend. Si se filtra, revócala y crea otra de inmediato.",
          "No compartas datos sensibles en un prompt: contraseñas, tokens, datos personales de clientes o leads, información confidencial de la empresa. Envía solo lo mínimo necesario.",
          "Revisa las políticas de datos de tu cuenta y plan antes de ingresar información de la empresa, porque cambian según el tipo de cuenta.",
          "Verifica siempre: contrasta datos, ejecuta y prueba el código generado, y revisa las fuentes. La responsabilidad del resultado es tuya.",
          "Si no puedes explicar el código que generó la IA, no lo subas.",
          "Controla costos y límites: limita la longitud de la entrada y de la salida y respeta los límites de uso de tu plan.",
          "Maneja los errores: fallos de red, límite excedido, respuestas vacías o bloqueadas. La app no debe romperse si la IA falla.",
          "Evalúa con un conjunto de pruebas: guarda de 5 a 10 casos de ejemplo y vuelve a probarlos cada vez que cambies el prompt o el modelo.",
          "Cuida el sesgo: los modelos pueden reflejar sesgos. Revisa con especial cuidado los textos que afecten a personas, como el feedback sobre un pasante.",
          "Sé transparente: indica en tu equipo cuándo y cómo usaste IA, y deja que un humano apruebe lo que se muestra como evaluación oficial.",
        ],
        codeTitle: "Checklist de seguridad antes de hacer commit",
        codeLanguage: "text",
        codeSnippet: `===== .gitignore =====
node_modules/
.env
.env.local

===== .env.example (SÍ se sube a Git, sin secretos reales) =====
GEMINI_API_KEY=pega_aqui_tu_clave_de_AI_Studio
# Ejemplo de modelo: gemini-3.7-flash (confirma el vigente en AI Studio)
GEMINI_MODEL=pega_aqui_el_ID_del_modelo

===== Revisión antes de subir tu código =====
[ ] La API key no aparece en ningún archivo del proyecto
[ ] Ninguna variable de Gemini usa el prefijo NEXT_PUBLIC_
[ ] El archivo .env.local está en el .gitignore
[ ] La llamada a Gemini se hace solo desde el servidor
[ ] La entrada se valida (tipo y longitud máxima) antes de llamar al modelo
[ ] La respuesta de la IA se valida antes de mostrarla o guardarla
[ ] Los errores se registran en el servidor y el usuario recibe un mensaje genérico
[ ] No se envían datos sensibles ni innecesarios en el prompt
[ ] Probé el prompt con al menos 5 casos distintos, incluido uno difícil

===== Si subiste una clave por error =====
1. Revócala de inmediato en Google AI Studio y crea una nueva
2. Actualiza tu .env.local con la clave nueva
3. Avisa a tu mentor
(Borrar el commit no alcanza: la clave queda en el historial de Git)`,
      },
    ],
    practiceTitle: "Reto: asistente de feedback con Gemini",
    practiceDescription:
      "Construye un endpoint en Next.js que reciba la descripción de un entregable (por ejemplo, el de otro módulo) y devuelva retroalimentación estructurada generada con Gemini. Prototipa primero el prompt en Google AI Studio con instrucciones de sistema y pruébalo con al menos 5 entradas distintas. Luego impleméntalo en un Route Handler (POST /api/feedback-ai) que valide la entrada y la salida con Zod, mantenga la API key solo en el servidor y maneje los errores. Agrega una pequeña interfaz con un formulario controlado que muestre el resumen, las fortalezas y las mejoras, con estados de carga y error. Finalmente, documenta tu prompt y las limitaciones que encontraste en el README.",
    practiceChecklist: [
      "Prototipe el prompt en Google AI Studio con instrucciones de sistema, formato de salida en JSON y al menos 5 entradas de prueba distintas.",
      "Cree la API key, guárdela en .env.local junto con GEMINI_MODEL, y compruebe que el .env.local esté en el .gitignore y que no use el prefijo NEXT_PUBLIC_.",
      "Implemente el Route Handler POST /api/feedback-ai que llame a Gemini solo desde el servidor con el SDK @google/genai.",
      "Valide la entrada con Zod (tipo y longitud) y responda 400 si es inválida.",
      "Valide la respuesta del modelo con un esquema Zod y responda 502 con un mensaje genérico si falla, registrando el detalle solo en el servidor.",
      "Cree un formulario controlado que llame al endpoint y muestre resumen, fortalezas y mejoras, con estados de carga y de error.",
      "Documente en el README el prompt final, cómo ejecutar el proyecto y al menos dos limitaciones o casos borde encontrados.",
    ],
    evidencePlaceholder: "Enlace al repositorio con tu endpoint y el README con el prompt documentado",
    quiz: [
      {
        id: "ai-q1",
        question: "¿Qué es un prompt?",
        options: [
          "Una clave secreta de la API.",
          "La instrucción o entrada que se le da al modelo para que genere una respuesta.",
          "Un tipo de modelo de Google.",
        ],
        correctIndex: 1,
        explanation: "El prompt es lo que le pides al modelo. La calidad de la respuesta depende en gran parte de qué tan claro y completo sea.",
      },
      {
        id: "ai-q2",
        question: "¿Para qué sirve principalmente Google AI Studio?",
        options: [
          "Para experimentar con Gemini, ajustar prompts y obtener una API key.",
          "Para alojar bases de datos relacionales.",
          "Para reemplazar el control de versiones con Git.",
        ],
        correctIndex: 0,
        explanation: "AI Studio es el espacio web para probar prompts y parámetros sin escribir código, y desde donde se genera la API key.",
      },
      {
        id: "ai-q3",
        question: "¿Qué es una alucinación en un modelo de IA?",
        options: [
          "Un error de conexión a internet.",
          "Una respuesta inventada que suena convincente.",
          "Una respuesta demasiado corta.",
        ],
        correctIndex: 1,
        explanation: "Los modelos predicen texto probable, no verifican hechos, por eso pueden inventar datos con total seguridad. De ahí la importancia de verificar.",
      },
      {
        id: "ai-q4",
        question: "¿Qué función cumplen las system instructions?",
        options: [
          "Borran el historial de la conversación.",
          "Definen reglas persistentes como el rol, el tono y las restricciones del modelo.",
          "Aumentan la velocidad de la conexión.",
        ],
        correctIndex: 1,
        explanation: "Las instrucciones de sistema separan las reglas fijas del dato variable de cada llamada y se mantienen durante toda la sesión.",
      },
      {
        id: "ai-q5",
        question: "Vas a usar el modelo para clasificar tickets en categorías. ¿Qué temperatura conviene?",
        options: [
          "Baja, porque se busca una respuesta predecible y consistente.",
          "Alta, para que cada clasificación sea más creativa.",
          "Da igual: la temperatura no afecta las respuestas.",
        ],
        correctIndex: 0,
        explanation: "En tareas deterministas como clasificar o extraer datos conviene una temperatura baja. La alta se reserva para tareas creativas.",
      },
      {
        id: "ai-q6",
        question: "¿Qué es un token?",
        options: [
          "Una contraseña de usuario.",
          "Un comando de Git.",
          "Una unidad de texto que procesa el modelo y que suele determinar el costo y los límites.",
        ],
        correctIndex: 2,
        explanation: "El modelo divide el texto en tokens. Se usan para medir la entrada y la salida, y por eso conviene limitar su longitud.",
      },
      {
        id: "ai-q7",
        question: "¿Qué es un prompt few-shot?",
        options: [
          "Uno que incluye ejemplos de entrada y salida para mostrar el resultado esperado.",
          "Uno de menos de cinco palabras.",
          "Uno que se envía varias veces seguidas.",
        ],
        correctIndex: 0,
        explanation: "Dar uno o dos ejemplos suele mejorar la consistencia del formato más que agregar más texto de instrucciones.",
      },
      {
        id: "ai-q8",
        question: "¿Cuál de estos prompts es mejor?",
        options: [
          "Hazme un texto de marketing.",
          "Eres redactor de marketing. Escribe 3 asuntos de correo, de máximo 50 caracteres, para lanzar una app de finanzas. Devuélvelos en una lista.",
          "Escribe correos.",
        ],
        correctIndex: 1,
        explanation: "El segundo define rol, tarea, restricciones y formato de salida, así que el modelo no tiene que adivinar nada.",
      },
      {
        id: "ai-q9",
        question: "¿Por qué conviene pedir un formato de salida explícito?",
        options: [
          "Para que el modelo no tenga que adivinar la estructura y tu código pueda procesar la respuesta.",
          "Para que la respuesta sea más lenta.",
          "Porque el modelo no entiende texto libre.",
        ],
        correctIndex: 0,
        explanation: "Un formato definido hace la respuesta predecible, lo que es clave cuando otro programa va a leerla.",
      },
      {
        id: "ai-q10",
        question: "Necesitas resumir un texto, clasificarlo y redactar una respuesta. ¿Qué estrategia ayuda más?",
        options: [
          "Escribir todo el prompt en mayúsculas.",
          "Hacerlo en un solo mensaje vago.",
          "Dividir la tarea en pasos o prompts encadenados que puedas probar por separado.",
        ],
        correctIndex: 2,
        explanation: "Las tareas complejas se resuelven mejor en pasos pequeños, que además son más fáciles de probar y corregir.",
      },
      {
        id: "ai-q11",
        question: "¿Dónde debe guardarse y usarse la GEMINI_API_KEY en un proyecto Next.js?",
        options: [
          "En una variable con el prefijo NEXT_PUBLIC_ para que el frontend pueda usarla.",
          "Escrita directamente en un componente del frontend.",
          "En una variable de entorno de servidor, usada solo en Route Handlers o Server Actions, y nunca en Git.",
        ],
        correctIndex: 2,
        explanation: "El prefijo NEXT_PUBLIC_ expone la variable al navegador. La clave debe vivir únicamente en el servidor.",
      },
      {
        id: "ai-q12",
        question: "Subiste tu API key por accidente a un repositorio público. ¿Qué haces primero?",
        options: [
          "Borrar el commit y no hacer nada más.",
          "Revocar la clave y generar una nueva.",
          "Esperar a ver si alguien la usa.",
        ],
        correctIndex: 1,
        explanation: "Aunque borres el commit, la clave queda en el historial y puede haber sido copiada. Hay que revocarla y crear otra de inmediato.",
      },
      {
        id: "ai-q13",
        question: "¿Por qué la llamada a Gemini debe hacerse desde el backend y no desde el navegador?",
        options: [
          "Porque el navegador no soporta fetch.",
          "Porque todo lo que corre en el navegador es visible, así que expondrías la clave y tu cuota.",
          "Para que la respuesta del modelo llegue más rápido.",
        ],
        correctIndex: 1,
        explanation: "Cualquier persona puede inspeccionar el código y las peticiones del navegador. Si la clave está ahí, puede ser copiada y usada.",
      },
      {
        id: "ai-q14",
        question: "¿Cuál de estos datos NO debes enviar en un prompt?",
        options: [
          "Una pregunta general sobre un concepto.",
          "Un fragmento de código público de ejemplo.",
          "Contraseñas, tokens o datos personales de clientes.",
        ],
        correctIndex: 2,
        explanation: "Envía solo lo mínimo necesario. Los datos sensibles y la información confidencial no deben salir de tus sistemas sin autorización.",
      },
      {
        id: "ai-q15",
        question: "Tu endpoint recibe un JSON generado por el modelo. ¿Qué haces con él antes de usarlo?",
        options: [
          "Mostrarlo directamente: el modelo siempre respeta el formato.",
          "Parsearlo y validarlo con un esquema (por ejemplo Zod), manejando el caso en que sea inválido.",
          "Ignorar los errores y mostrar lo que haya.",
        ],
        correctIndex: 1,
        explanation: "La IA es una sugerencia, no una garantía. Aunque se pida JSON, el contenido puede venir incompleto o con otra forma, así que se valida igual que cualquier entrada externa.",
      },
      {
        id: "ai-q16",
        question: "¿Qué configuras en la llamada a la API para pedir que la respuesta salga como JSON?",
        options: [
          "responseMimeType con el valor application/json en la configuración.",
          "Cambiar el método de la petición a PATCH.",
          "Subir la temperatura al máximo.",
        ],
        correctIndex: 0,
        explanation: "La salida estructurada mejora el formato, pero sigue siendo necesario validar el contenido de la respuesta.",
      },
      {
        id: "ai-q17",
        question: "La llamada a Gemini falla o se excede el límite de uso. ¿Cómo debe responder tu endpoint?",
        options: [
          "Enviando al usuario el error completo con el stack.",
          "Registrando el detalle en el servidor y devolviendo un mensaje genérico con un código de error adecuado.",
          "Dejando la petición colgada sin responder.",
        ],
        correctIndex: 1,
        explanation: "El detalle interno solo sirve al equipo. Al usuario se le da un mensaje genérico para no filtrar información y para que la app no se rompa.",
      },
      {
        id: "ai-q18",
        question: "Cambiaste el prompt y quieres saber si mejoró. ¿Qué haces?",
        options: [
          "Probarlo con un conjunto fijo de casos de ejemplo y comparar los resultados.",
          "Confiar en tu intuición con una sola prueba.",
          "Borrar los casos anteriores para no confundirte.",
        ],
        correctIndex: 0,
        explanation: "Un conjunto fijo de casos permite comparar de forma objetiva antes y después de cada cambio, y detectar si algo que funcionaba dejó de funcionar.",
      },
      {
        id: "ai-q19",
        question: "La IA generó código para tu tarea. ¿Qué haces antes de entregarlo?",
        options: [
          "Subirlo directamente: la IA no se equivoca.",
          "Borrar los comentarios para que parezca tuyo.",
          "Entenderlo, ejecutarlo y probarlo.",
        ],
        correctIndex: 2,
        explanation: "La responsabilidad del resultado es tuya. Si no puedes explicar el código, no debes subirlo.",
      },
      {
        id: "ai-q20",
        question: "¿Cuál es la mejor actitud al usar IA en tu pasantía?",
        options: [
          "Ocultar que la usaste.",
          "Usarla como asistente, verificar sus resultados y ser transparente sobre su uso.",
          "Aceptar siempre la primera respuesta.",
        ],
        correctIndex: 1,
        explanation: "La IA acelera tu trabajo, pero no reemplaza tu criterio. Verifica, entiende lo que entregas y comunica con transparencia cuándo la usaste.",
      },
    ],
    resources: [
      { label: "Google AI Studio", url: "https://aistudio.google.com/", type: "Referencia" },
      { label: "Documentación oficial de la API de Gemini", url: "https://ai.google.dev/gemini-api/docs", type: "Documentación" },
      { label: "Guía de inicio rápido de la API de Gemini", url: "https://ai.google.dev/gemini-api/docs/quickstart", type: "Guía" },
    ],
  },
];

export function getModuleBySlug(slug: string): OnboardingModule | undefined {
  return ONBOARDING_MODULES.find((mod) => mod.slug === slug);
}

export function getNextModule(currentSlug: string): OnboardingModule | undefined {
  const idx = ONBOARDING_MODULES.findIndex((mod) => mod.slug === currentSlug);
  if (idx === -1 || idx + 1 >= ONBOARDING_MODULES.length) return undefined;
  return ONBOARDING_MODULES[idx + 1];
}
