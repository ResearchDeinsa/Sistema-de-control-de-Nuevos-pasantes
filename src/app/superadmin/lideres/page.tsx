"use client";

import React, { useState, useEffect } from "react";
import { MaterialIcon } from "@/src/components/dashboard/MaterialIcon";
import {
  AdminStateService,
  LeaderUser,
  SectorArea,
} from "@/src/services/adminStateService";

export default function SuperAdminLideresPage() {
  const [leaders, setLeaders] = useState<LeaderUser[]>([]);
  const [departments, setDepartments] = useState<string[]>([]);
  const [newDeptName, setNewDeptName] = useState("");
  const [emailInput, setEmailInput] = useState("");
  const [sectorInput, setSectorInput] = useState<SectorArea>("Ingeniería - R&D");
  const [scopeAll, setScopeAll] = useState(true);

  // Permisos configurables (switches)
  const [permModules, setPermModules] = useState(true);
  const [permConnections, setPermConnections] = useState(true);
  const [permDeliveries, setPermDeliveries] = useState(true);
  const [permRanking, setPermRanking] = useState(true);
  const [permEditModules, setPermEditModules] = useState(true); // Permitido para que líderes cambien módulos
  const [permGradeInterns, setPermGradeInterns] = useState(true);

  const [searchLeader, setSearchLeader] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useEffect(() => {
    const sync = () => {
      setLeaders(AdminStateService.getLeaders());
      setDepartments(AdminStateService.getDepartments());
    };
    sync();
    return AdminStateService.subscribeLiveState(sync, 2000);
  }, []);

  function handleCreateDepartment(e: React.FormEvent) {
    e.preventDefault();
    if (!newDeptName.trim()) return;
    AdminStateService.createDepartment(newDeptName.trim());
    setSuccessMsg(`Departamento "${newDeptName.trim()}" creado para toda la plataforma.`);
    setNewDeptName("");
    setDepartments(AdminStateService.getDepartments());
    setTimeout(() => setSuccessMsg(""), 3500);
  }

  function handleDeleteDepartment(name: string) {
    AdminStateService.deleteDepartment(name);
    setDepartments(AdminStateService.getDepartments());
    setSuccessMsg(`Departamento "${name}" eliminado.`);
    setTimeout(() => setSuccessMsg(""), 3500);
  }

  function handleAssignLeaderDept(leaderId: string, sector: string) {
    AdminStateService.assignLeaderDepartment(leaderId, sector);
    setLeaders(AdminStateService.getLeaders());
    setSuccessMsg(`Departamento actualizado a "${sector}" en tiempo real.`);
    setTimeout(() => setSuccessMsg(""), 3500);
  }

  function handleCreateLeader(e: React.FormEvent) {
    e.preventDefault();
    if (!emailInput) return;

    AdminStateService.addLeader({
      name: emailInput.split("@")[0].toUpperCase(),
      email: emailInput,
      role: "lider",
      sector: sectorInput,
      status: "activo",
      assignedPasanteIds: [],
      permissions: {
        viewModuleProgress: permModules,
        viewConnections: permConnections,
        viewDeliveries: permDeliveries,
        viewRanking: permRanking,
        editModules: permEditModules,
        gradeInterns: permGradeInterns,
      },
      accessExpiry: "30 jun 2027",
      twoFactorActive: true,
      lastAccess: "Recién asignado",
    });

    setSuccessMsg(`¡Acceso delegado otorgado con éxito a ${emailInput}!`);
    setTimeout(() => setSuccessMsg(""), 3500);
  }

  function handleToggleLeader(id: string) {
    AdminStateService.toggleLeaderStatus(id);
  }

  const activePermsCount = [
    permModules,
    permConnections,
    permDeliveries,
    permRanking,
    permEditModules,
    permGradeInterns,
  ].filter(Boolean).length;

  return (
    <div className="space-y-6">
      {/* Encabezado (Imagen 12 Izquierda) */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#F05A28]">
            USUARIOS Y ROLES · ACCESOS DELEGADOS
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#121316] tracking-tight">
            Accesos de líderes de sector
          </h1>
          <p className="mt-1 text-xs text-[#6C707A]">
            Agrega la cuenta de un líder y decide qué puede mirar y gestionar de sus pasantes.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => alert("Lista de líderes exportada.")}
            className="rounded-2xl border border-[#E5DFD5] bg-white px-4 py-2.5 text-xs font-bold text-[#121316] hover:bg-[#F5F0E8] transition-colors"
          >
            Exportar lista
          </button>
          <button
            type="button"
            onClick={() => {
              const el = document.getElementById("leader-email-input");
              el?.focus();
            }}
            className="flex items-center gap-1.5 rounded-2xl bg-[#F05A28] px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-[#F05A28]/25 hover:bg-[#E04D1B] transition-colors cursor-pointer"
          >
            <MaterialIcon name="person" size={14} />
            <span>+ Nuevo líder</span>
          </button>
        </div>
      </div>

      {successMsg && (
        <div className="flex items-center gap-2 rounded-2xl bg-emerald-50 border border-emerald-200 p-3.5 text-xs font-bold text-emerald-800 animate-in fade-in">
          <MaterialIcon name="check_circle" size={16} className="text-emerald-600" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Gestión exclusiva de Departamentos por Super Admin */}
      <div className="rounded-3xl border border-[#EAE5DB] bg-white p-6 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#F05A28]">
              ADMINISTRACIÓN EXCLUSIVA DE SUPER ADMIN
            </span>
            <h2 className="text-base font-extrabold text-[#121316]">
              Departamentos de la organización ({departments.length})
            </h2>
            <p className="text-xs text-neutral-500">
              Solo Super Admin crea, elimina y asigna los departamentos a cada supervisor.
            </p>
          </div>
        </div>

        <form onSubmit={handleCreateDepartment} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <input
            type="text"
            value={newDeptName}
            onChange={(e) => setNewDeptName(e.target.value)}
            placeholder="Nombre del departamento (ej. Diseño UX)"
            className="sm:col-span-2 rounded-2xl border border-[#E5DFD5] bg-[#FAF7F2] px-3.5 py-2 text-xs font-semibold outline-none focus:bg-white focus:border-[#F05A28]"
          />
          <button
            type="submit"
            className="rounded-2xl bg-[#121316] px-4 py-2 text-xs font-bold text-white hover:bg-black cursor-pointer"
          >
            + Crear departamento
          </button>
        </form>

        <div className="flex flex-wrap gap-2">
          {departments.map((d) => (
            <div
              key={d}
              className="inline-flex items-center gap-2 rounded-full border border-[#E5DFD5] bg-[#FAF7F2] px-3 py-1.5 text-xs"
            >
              <span className="font-bold text-[#121316]">{d}</span>
              {departments.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleDeleteDepartment(d)}
                  className="ml-1 text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                  title="Eliminar departamento"
                >
                  ×
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Grid: Formulario (Izquierda) + Vista Previa y Lista (Derecha) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Formulario "Dar acceso a una cuenta" (5 de 12) */}
        <div className="lg:col-span-5 rounded-3xl border border-[#EAE5DB] bg-white p-6 shadow-2xs space-y-5">
          <h2 className="text-base font-extrabold text-[#121316]">
            Dar acceso a una cuenta
          </h2>
          <p className="text-xs text-neutral-500 -mt-3 leading-relaxed">
            La persona recibirá un correo de confirmación y deberá activar su 2FA al entrar.
          </p>

          <form onSubmit={handleCreateLeader} className="space-y-4">
            {/* Correo */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-bold uppercase text-[#121316]">
                  Correo de la cuenta
                </label>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600">
                  <MaterialIcon name="check_circle" size={12} />
                  <span>Cuenta válida</span>
                </span>
              </div>
              <input
                id="leader-email-input"
                type="email"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="supervisor.area@deinsaglobal.com"
                className="w-full rounded-2xl border border-[#E5DFD5] bg-[#FAF7F2] py-2 px-3.5 text-xs sm:text-sm font-semibold text-[#121316] outline-none focus:bg-white focus:border-[#F05A28]"
              />
            </div>

            {/* Sector / Área */}
            <div>
              <label className="block text-[11px] font-bold uppercase text-[#121316] mb-1">
                Departamento asignado
              </label>
              <select
                value={sectorInput}
                onChange={(e) => setSectorInput(e.target.value as SectorArea)}
                className="w-full rounded-2xl border border-[#E5DFD5] bg-[#FAF7F2] py-2 px-3.5 text-xs sm:text-sm font-semibold text-[#121316] outline-none focus:bg-white focus:border-[#F05A28]"
              >
                <option value="Todos los departamentos">Todos los departamentos</option>
                {departments.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            {/* Pasantes que puede ver */}
            <div>
              <label className="block text-[11px] font-bold uppercase text-[#121316] mb-1.5">
                Pasantes que puede ver
              </label>
              <div className="space-y-1.5 text-xs">
                <label className="flex items-center gap-2 cursor-pointer font-medium text-neutral-800">
                  <input
                    type="radio"
                    name="scope"
                    checked={scopeAll}
                    onChange={() => setScopeAll(true)}
                    className="accent-[#F05A28]"
                  />
                  <span>Todos los pasantes de su sector (8)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer font-medium text-neutral-800">
                  <input
                    type="radio"
                    name="scope"
                    checked={!scopeAll}
                    onChange={() => setScopeAll(false)}
                    className="accent-[#F05A28]"
                  />
                  <span>Solo pasantes seleccionados</span>
                </label>
              </div>
            </div>

            {/* Permisos Switches (Exacto a Imagen 12) */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-[11px] font-bold uppercase text-[#121316]">
                  Permisos
                </label>
                <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-bold text-orange-800">
                  {activePermsCount}/6 activos
                </span>
              </div>

              <div className="space-y-2.5 rounded-2xl bg-[#FAF7F2] border border-[#EAE5DB] p-3 text-xs">
                {/* 1. Ver avance */}
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-bold text-[#121316]">Ver avance de módulos</p>
                    <p className="text-[10px] text-neutral-400">Qué módulos tiene cada pasante y su porcentaje</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={permModules}
                    onChange={(e) => setPermModules(e.target.checked)}
                    className="h-4 w-4 accent-[#F05A28] cursor-pointer"
                  />
                </div>

                {/* 2. Ver conexiones */}
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-bold text-[#121316]">Ver conexiones</p>
                    <p className="text-[10px] text-neutral-400">Quién se ha conectado, cuándo y quién no</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={permConnections}
                    onChange={(e) => setPermConnections(e.target.checked)}
                    className="h-4 w-4 accent-[#F05A28] cursor-pointer"
                  />
                </div>

                {/* 3. Ver entregas */}
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-bold text-[#121316]">Ver entregas y tareas</p>
                    <p className="text-[10px] text-neutral-400">Tareas entregadas, pendientes y atrasadas</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={permDeliveries}
                    onChange={(e) => setPermDeliveries(e.target.checked)}
                    className="h-4 w-4 accent-[#F05A28] cursor-pointer"
                  />
                </div>

                {/* 4. Ver ranking */}
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-bold text-[#121316]">Ver ranking y logros</p>
                    <p className="text-[10px] text-neutral-400">Puntos, medallas y posición del pasante</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={permRanking}
                    onChange={(e) => setPermRanking(e.target.checked)}
                    className="h-4 w-4 accent-[#F05A28] cursor-pointer"
                  />
                </div>

                {/* 5. Editar módulos (Requerimiento de usuario) */}
                <div className="flex items-center justify-between pt-1 border-t border-[#EAE5DB]">
                  <div>
                    <p className="font-bold text-[#F05A28]">Editar módulos o contenido</p>
                    <p className="text-[10px] text-neutral-400">Permite al líder cambiar módulos y agregar pistas</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={permEditModules}
                    onChange={(e) => setPermEditModules(e.target.checked)}
                    className="h-4 w-4 accent-[#F05A28] cursor-pointer"
                  />
                </div>

                {/* 6. Calificar o gestionar pasantes */}
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-bold text-[#F05A28]">Calificar o manipular pasantes</p>
                    <p className="text-[10px] text-neutral-400">Asignar pasantes a su sector y enviar feedback</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={permGradeInterns}
                    onChange={(e) => setPermGradeInterns(e.target.checked)}
                    className="h-4 w-4 accent-[#F05A28] cursor-pointer"
                  />
                </div>
              </div>
            </div>

            {/* Vigencia */}
            <div>
              <label className="block text-[11px] font-bold uppercase text-[#121316] mb-1">
                Vigencia del acceso
              </label>
              <select className="w-full rounded-2xl border border-[#E5DFD5] bg-[#FAF7F2] py-2 px-3 text-xs outline-none">
                <option>Hasta el 30 jun 2027 (Fin del período de pasantía)</option>
                <option>Hasta el 31 dic 2026</option>
                <option>Indefinido</option>
              </select>
            </div>

            {/* Botones acción */}
            <div className="pt-2 flex gap-2">
              <button
                type="reset"
                className="flex-1 rounded-2xl border border-neutral-300 bg-white py-2.5 text-xs font-bold text-neutral-700 hover:bg-[#F5F0E8]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="flex-1 rounded-2xl bg-[#F05A28] py-2.5 text-xs font-bold text-white shadow-md hover:bg-[#E04D1B] cursor-pointer"
              >
                Dar acceso
              </button>
            </div>
          </form>
        </div>

        {/* Vista Previa y Tabla de Líderes (7 de 12) (Imagen 12) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Card Vista Previa */}
          <div className="rounded-3xl bg-[#121316] text-white p-6 shadow-xl">
            <span className="text-[10px] font-bold uppercase tracking-wider text-orange-400">
              VISTA PREVIA · ASÍ QUEDARÁ EL ACCESO
            </span>

            <div className="mt-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#F05A28] text-sm font-black text-white">
                  VA
                </div>
                <div>
                  <p className="text-sm font-black">{emailInput || "nuevo.supervisor@deinsaglobal.com"}</p>
                  <p className="text-xs text-neutral-400">
                    Líder de sector · {sectorInput}
                  </p>
                </div>
              </div>

              <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-bold text-orange-300">
                GESTIÓN ACTIVA
              </span>
            </div>

            <div className="mt-4 space-y-2 pt-4 border-t border-white/10 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-neutral-400 font-bold">PUEDE:</span>
                <span className="rounded-md bg-white/10 px-2 py-0.5 text-[10px]">
                  + Avance de módulos
                </span >
                <span className="rounded-md bg-white/10 px-2 py-0.5 text-[10px]">
                  + Conexiones
                </span>
                <span className="rounded-md bg-white/10 px-2 py-0.5 text-[10px]">
                  + Entregas y tareas
                </span>
                {permEditModules && (
                  <span className="rounded-md bg-orange-500/20 text-orange-300 px-2 py-0.5 text-[10px] font-bold">
                    + Editar módulos
                  </span>
                )}
                {permGradeInterns && (
                  <span className="rounded-md bg-orange-500/20 text-orange-300 px-2 py-0.5 text-[10px] font-bold">
                    + Manipular pasantes
                  </span>
                )}
              </div>

              <p className="text-[11px] text-neutral-400 pt-2 italic">
                Todo lo que este líder haga quedará registrado en la bitácora de auditoría.
              </p>
            </div>
          </div>

          {/* Tabla Líderes con Acceso (Imagen 12) */}
          <div className="rounded-3xl border border-[#EAE5DB] bg-white p-6 shadow-2xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="text-base font-extrabold text-[#121316]">
                  Líderes con acceso
                </h3>
                <p className="text-xs text-neutral-400">
                  {leaders.length} cuentas · 5 sectores
                </p>
              </div>

              <div className="relative min-w-[180px]">
                <input
                  type="text"
                  placeholder="Buscar líder o sector..."
                  value={searchLeader}
                  onChange={(e) => setSearchLeader(e.target.value)}
                  className="w-full rounded-2xl border border-[#E5DFD5] bg-[#FAF7F2] py-1.5 px-3 text-xs outline-none focus:bg-white"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF7F2] border-b border-[#EAE5DB] text-[10px] font-bold uppercase tracking-wider text-neutral-500">
                  <tr>
                    <th className="py-2.5 px-3">Líder / Supervisor</th>
                    <th className="py-2.5 px-2">Departamento</th>
                    <th className="py-2.5 px-2">Permisos</th>
                    <th className="py-2.5 px-2">Estado</th>
                    <th className="py-2.5 px-3 text-right">Acciones Super Admin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAE5DB]">
                  {leaders
                    .filter(
                      (l) =>
                        !searchLeader.trim() ||
                        l.name.toLowerCase().includes(searchLeader.toLowerCase()) ||
                        l.email.toLowerCase().includes(searchLeader.toLowerCase()) ||
                        l.sector.toLowerCase().includes(searchLeader.toLowerCase()),
                    )
                    .map((lead) => {
                      const needsApproval =
                        lead.status === "bloqueado" ||
                        !lead.sector ||
                        lead.sector === "Sin asignar";
                      return (
                    <tr key={lead.id} className="hover:bg-[#FAF7F2]/60">
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2">
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-xs font-black text-[#F05A28]">
                            {lead.name.charAt(0)}
                          </div>
                          <div>
                            <p className="font-bold text-[#121316]">{lead.name}</p>
                            <p className="text-[10px] text-neutral-400">{lead.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-2 font-semibold text-neutral-700">
                        <select
                          value={lead.sector}
                          onChange={(e) => handleAssignLeaderDept(lead.id, e.target.value)}
                          className="rounded-xl border border-[#E5DFD5] bg-[#FAF7F2] px-2.5 py-1 text-xs font-semibold text-[#121316] outline-none focus:border-[#F05A28]"
                        >
                          <option value="Sin asignar">Sin asignar</option>
                          <option value="Todos los departamentos">Todos los departamentos</option>
                          {departments.map((d) => (
                            <option key={d} value={d}>
                              {d}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-2 text-neutral-600 font-bold">
                        {Object.values(lead.permissions).filter(Boolean).length} / 6
                      </td>
                      <td className="py-3 px-2">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            !needsApproval
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {!needsApproval
                            ? "Activo"
                            : lead.status === "bloqueado"
                            ? "Pend. permisos"
                            : "Sin sector"}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          {lead.status === "bloqueado" && (
                            <button
                              type="button"
                              onClick={() => {
                                AdminStateService.approveLeader(
                                  lead.id,
                                  lead.sector,
                                );
                                setLeaders(AdminStateService.getLeaders());
                                setSuccessMsg(
                                  `Permisos de líder aprobados para ${lead.email}. Asigna un departamento si aún aparece "Sin asignar".`,
                                );
                                setTimeout(() => setSuccessMsg(""), 3500);
                              }}
                              className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700 cursor-pointer"
                            >
                              Aprobar líder
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              AdminStateService.convertLeaderToPasante(lead.id);
                              setLeaders(AdminStateService.getLeaders());
                              setSuccessMsg(
                                `${lead.name} convertido a Pasante en vivo.`,
                              );
                              setTimeout(() => setSuccessMsg(""), 3500);
                            }}
                            className="rounded-lg border border-[#E5DFD5] bg-[#FAF7F2] px-2.5 py-1 text-[11px] font-bold text-[#121316] hover:border-[#F05A28] hover:text-[#F05A28] cursor-pointer"
                          >
                            Pasar a Pasante
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleLeader(lead.id)}
                            className="text-[11px] font-bold text-[#F05A28] hover:underline cursor-pointer px-1"
                          >
                            {lead.status === "activo" ? "Revocar" : "Reactivar"}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              AdminStateService.deleteLeader(lead.id);
                              setLeaders(AdminStateService.getLeaders());
                              setSuccessMsg(`Líder ${lead.name} eliminado.`);
                              setTimeout(() => setSuccessMsg(""), 3500);
                            }}
                            className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer px-1"
                          >
                            Eliminar
                          </button>
                        </div>
                      </td>
                    </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
