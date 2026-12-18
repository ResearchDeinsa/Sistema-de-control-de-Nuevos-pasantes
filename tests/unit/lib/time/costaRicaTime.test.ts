import { describe, expect, it } from "vitest";
import {
  getControlSessionsForDate,
  getControlSessionTimesForDate,
  parseHHMM,
  evaluateEntryWindow,
  type CostaRicaNow,
} from "@/src/lib/time/costaRicaTime";
import { INITIAL_ATTENDANCE_CONFIG } from "@/src/services/adminTypes";

function makeCostaRicaNow(totalMinutes: number, second = 0): CostaRicaNow {
  const hour = Math.floor(totalMinutes / 60);
  const minute = totalMinutes % 60;

  return {
    dateStr: "2024-06-03",
    year: 2024,
    month: 5,
    day: 3,
    hour,
    minute,
    second,
    totalMinutes,
    hhmm: `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`,
    formattedClock: "",
    formattedDate: "",
  };
}

describe("Análisis de horas HH:mm", () => {
  it.each([
    ["00:00", { hour: 0, minute: 0, totalMinutes: 0 }],
    ["13:05", { hour: 13, minute: 5, totalMinutes: 785 }],
    ["23:59", { hour: 23, minute: 59, totalMinutes: 1439 }],
    ["7:5", { hour: 7, minute: 5, totalMinutes: 425 }],
  ] as const)("interpreta correctamente %s", (value, expected) => {
    expect(parseHHMM(value, 7, 30)).toEqual(expected);
  });

  it.each(["", "25:00", "12:60", "bad", undefined])(
    "usa el valor de respaldo cuando la entrada no es válida: %s",
    (value) => {
      expect(parseHHMM(value, 7, 30)).toEqual({
        hour: 7,
        minute: 30,
        totalMinutes: 450,
      });
    },
  );
});

describe("Sesiones de control por fecha", () => {
  it("no programa sesiones de control durante el fin de semana", () => {
    expect(getControlSessionsForDate("2024-06-08")).toEqual([]);
  });

  it("programa las dos sesiones en un día hábil normal", () => {
    const sessions = getControlSessionsForDate("2024-06-03");

    expect(
      sessions.map(({ id, hour, minute }) => ({ id, hour, minute })),
    ).toEqual([
      { id: "morning", hour: 10, minute: 50 },
      { id: "afternoon", hour: 15, minute: 50 },
    ]);
  });

  it("aplica la excepción de fecha aunque sea un día feriado", () => {
    const config = {
      ...INITIAL_ATTENDANCE_CONFIG,
      holidays: [{ date: "2024-06-03", label: "Feriado" }],
      controlDateOverrides: [
        {
          date: "2024-06-03",
          morningControlTime: "09:15",
          afternoonControlTime: "14:30",
        },
      ],
    };

    expect(getControlSessionTimesForDate("2024-06-03", config)).toEqual({
      active: true,
      morningControlTime: "09:15",
      afternoonControlTime: "14:30",
    });
  });
});

describe("Ventana de ingreso", () => {
  it.each([
    ["mañana", "06:44", "próxima", "morning", "upcoming"],
    ["mañana", "06:45", "abierta", "morning", "open"],
    ["mañana", "07:15", "abierta", "morning", "open"],
    ["mañana", "07:16", "tardía", "morning", "late"],
    ["mañana", "09:00", "tardía", "morning", "late"],
    ["mañana", "09:01", "cerrada", "morning", "closed"],
    ["tarde", "12:44", "próxima", "afternoon", "upcoming"],
    ["tarde", "12:45", "abierta", "afternoon", "open"],
    ["tarde", "13:15", "abierta", "afternoon", "open"],
    ["tarde", "13:16", "tardía", "afternoon", "late"],
    ["tarde", "15:00", "tardía", "afternoon", "late"],
    ["tarde", "15:01", "cerrada", "afternoon", "closed"],
  ] as const)(
    "para el turno %s a las %s, el estado es %s",
    (shiftLabel, time, statusLabel, shift, status) => {
      const [hour, minute] = time.split(":").map(Number);

      expect(
        evaluateEntryWindow(makeCostaRicaNow(hour * 60 + minute), shift).status,
      ).toBe(status);
    },
  );

  it("considera los segundos al llegar a los límites de apertura y cierre", () => {
    expect(
      evaluateEntryWindow(makeCostaRicaNow(7 * 60 + 14, 59), "morning")
        .secondsRemainingToClose,
    ).toBe(1);
    expect(
      evaluateEntryWindow(makeCostaRicaNow(7 * 60 + 15, 1), "morning").status,
    ).toBe("late");
    expect(
      evaluateEntryWindow(makeCostaRicaNow(9 * 60, 30), "morning").status,
    ).toBe("closed");
  });
});
