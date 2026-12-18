"use client";

import React, { useEffect, useMemo, useState } from "react";
import { MaterialIcon } from "@/src/components/dashboard/MaterialIcon";
import {
  AdminStateService,
  type LeaderUser,
  type PasanteUser,
} from "@/src/services/adminStateService";

type RoleFilter = "Todos" | "Pasantes" | "Líderes" | "Sin sector";

interface UnifiedPerson {
  kind: "pasante" | "lider";
  id: string;
  name: string;
  email: string;
  department: string;
  status: string;
  rawPasante?: PasanteUser;
  rawLeader?: LeaderUser;
}

export default function SuperAdminPasantesCrudPage() {
  const [pasantes, setPasantes] = useState<PasanteUser[]>([]);
  const [leaders, setLeaders] = useState<LeaderUser[]>([]);
  const [departments, setDepartments] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("Todos");
  const [selectedKey, setSelectedKey] = useState<string>("");
  const [notice, setNotice] = useState<string | null>(null);

  // Modal Agregar / Editar persona
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newRole, setNewRole] = useState<"pasante" | "lider">("pasante");
  const [newDept, setNewDept] = useState("Sin asignar");

  // Edición de nombre en panel lateral
  const [editName, setEditName] = useState("");

  useEffect(() => {
    const sync = () => {
      setPasantes(AdminStateService.getPasantes());
      setLeaders(AdminStateService.getLeaders());
      setDepartments(AdminStateService.getDepartments());
    };
    sync();
    return AdminStateService.subscribeLiveState(sync, 1800);
  }, []);

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 3500);
  };

  const allPeople: UnifiedPerson[] = useMemo(() => {
    const pasList: UnifiedPerson[] = pasantes.map((p) => ({
      kind: "pasante",
      id: p.id,
      name: p.name,
      email: p.email,
      department: p.department,
      status: p.status,
      rawPasante: p,
    }));
    const leadList: UnifiedPerson[] = leaders.map((l) => ({
      kind: "lider",
      id: l.id,
      name: l.name,
      email: l.email,
      department: l.sector,
      status: l.status,
      rawLeader: l,
    }));
    return [...leadList, ...pasList];
  }, [leaders, pasantes]);

  const filteredPeople = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allPeople.filter((person) => {
      if (roleFilter === "Pasantes" && person.kind !== "pasante") return false;
      if (roleFilter === "Líderes" && person.kind !== "lider") return false;
      if (
        roleFilter === "Sin sector" &&
        person.department !== "Sin asignar" &&
        person.status !== "pendiente_departamento"
      ) {
        return false;
      }
      if (!q) return true;
      return (
        person.name.toLowerCase().includes(q) ||
        person.email.toLowerCase().includes(q) ||
        person.department.toLowerCase().includes(q)
      );
    });
  }, [allPeople, roleFilter, search]);

  const selectedPerson =
    allPeople.find((p) => `${p.kind}:${p.id}` === selectedKey) ||
    filteredPeople[0] ||
    null;

  function handleSelectPerson(person: UnifiedPerson) {
    setSelectedKey(`${person.kind}:${person.id}`);
    setEditName(person.name);
  }

  function handleCreatePerson(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim() || !newEmail.trim()) return;

    if (newRole === "lider") {
      AdminStateService.addLeader({
        name: newName.trim(),
        email: newEmail.trim().toLowerCase(),
        role: "lider",
        sector: newDept,
        status: newDept === "Sin asignar" ? "bloqueado" : "activo",
        assignedPasanteIds: [],
        permissions: {
          viewModuleProgress: true,
          viewConnections: true,
          viewDeliveries: true,
          viewRanking: true,
          editModules: true,
          gradeInterns: true,
        },
        accessExpiry: "30 jun 2027",
        twoFactorActive: false,
        lastAccess: "Creado por Super Admin",
      });
      flash(`Supervisor "${newName.trim()}" agregado en vivo.`);
    } else {
      const created = AdminStateService.registerNewPasante(
        newName.trim(),
        newEmail.trim().toLowerCase(),
      );
      if (newDept !== "Sin asignar") {
        AdminStateService.acceptPasanteToDepartment(created.id, newDept);
      }
      flash(`Pasante "${newName.trim()}" agregado en vivo.`);
    }

    setShowCreateModal(false);
    setNewName("");
    setNewEmail("");
    setNewDept("Sin asignar");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#F05A28]">
            CRUD GLOBAL DE PERSONAS Y ROLES · EN VIVO
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#121316] tracking-tight">
            Gestión de Todas las Personas ({allPeople.length})
          </h1>
          <p className="mt-1 text-xs text-[#6C707A]">
            Administra pasantes y líderes desde un solo CRUD: crea, edita, cambia roles (Pasante ↔ Líder en vivo), asigna departamento o elimina.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-1.5 rounded-2xl bg-[#F05A28] px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-[#F05A28]/25 hover:bg-[#E04D1B] transition-colors cursor-pointer"
        >
          <MaterialIcon name="person_add" size={16} />
          <span>+ Agregar persona</span>
        </button>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-bold text-emerald-800">
          <MaterialIcon name="check_circle" size={16} className="text-emerald-600" />
          <span>{notice}</span>
        </div>
      )}

      {/* Búsqueda y filtros */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400">
            <MaterialIcon name="search" size={16} />
          </span>
          <input
            type="text"
            placeholder="Buscar por nombre, correo o departamento..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-2xl border border-[#E5DFD5] bg-white py-2 pl-10 pr-4 text-xs sm:text-sm text-[#121316] placeholder:text-neutral-400 outline-none focus:border-[#F05A28]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5 rounded-2xl bg-[#EBE6DC] p-1 border border-[#DDD6C9]">
          {(["Todos", "Pasantes", "Líderes", "Sin sector"] as const).map(
            (tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setRoleFilter(tab)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                  roleFilter === tab
                    ? "bg-[#121316] text-white shadow-xs"
                    : "text-[#6C707A] hover:text-[#121316]"
                }`}
              >
                {tab}
              </button>
            ),
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Tabla CRUD */}
        <div className="xl:col-span-8 rounded-3xl border border-[#EAE5DB] bg-white overflow-hidden shadow-2xs">
          {filteredPeople.length === 0 ? (
            <div className="p-10 text-center text-xs text-neutral-500">
              No hay personas registradas en este filtro todavía.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF7F2] border-b border-[#EAE5DB] text-[10px] font-bold uppercase tracking-wider text-neutral-500">
                  <tr>
                    <th className="py-3 px-4">Persona</th>
                    <th className="py-3 px-3">Rol</th>
                    <th className="py-3 px-3">Departamento</th>
                    <th className="py-3 px-3">Estado</th>
                    <th className="py-3 px-4 text-right">Cambio rápido de rol</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAE5DB]">
                  {filteredPeople.map((person) => {
                    const isSelected =
                      selectedPerson &&
                      `${selectedPerson.kind}:${selectedPerson.id}` ===
                        `${person.kind}:${person.id}`;
                    return (
                      <tr
                        key={`${person.kind}:${person.id}`}
                        onClick={() => handleSelectPerson(person)}
                        className={`hover:bg-[#FAF7F2] transition-colors cursor-pointer ${
                          isSelected ? "bg-[#FFF8F3]" : ""
                        }`}
                      >
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2.5">
                            <div
                              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-black text-white ${
                                person.kind === "lider"
                                  ? "bg-[#121316]"
                                  : "bg-[#F05A28]"
                              }`}
                            >
                              {person.name.charAt(0).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <p className="font-bold text-[#121316] truncate">
                                {person.name}
                              </p>
                              <p className="text-[11px] text-neutral-400 truncate">
                                {person.email}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              person.kind === "lider"
                                ? "bg-neutral-900 text-white"
                                : "bg-orange-100 text-[#F05A28]"
                            }`}
                          >
                            {person.kind === "lider" ? "Líder / Supervisor" : "Pasante"}
                          </span>
                        </td>
                        <td className="py-3 px-3 font-semibold text-neutral-700">
                          {person.department}
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              person.status === "activo"
                                ? "bg-emerald-100 text-emerald-700"
                                : person.status === "bloqueado"
                                ? "bg-red-100 text-red-700"
                                : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {person.status === "activo"
                              ? "Activo"
                              : person.status === "bloqueado"
                              ? "Bloqueado"
                              : "Pendiente"}
                          </span>
                        </td>
                        <td
                          className="py-3 px-4 text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {person.kind === "pasante" ? (
                            <button
                              type="button"
                              onClick={() => {
                                AdminStateService.convertPasanteToLeader(
                                  person.id,
                                  person.department,
                                );
                                flash(
                                  `${person.name} ahora es Líder / Supervisor en vivo.`,
                                );
                              }}
                              className="rounded-xl bg-[#121316] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-black cursor-pointer"
                            >
                              Asignar como Líder
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                AdminStateService.convertLeaderToPasante(
                                  person.id,
                                );
                                flash(
                                  `${person.name} pasado a Pasante en vivo.`,
                                );
                              }}
                              className="rounded-xl border border-[#F05A28] bg-[#FFF4EE] px-3 py-1.5 text-[11px] font-bold text-[#F05A28] hover:bg-[#F05A28] hover:text-white cursor-pointer"
                            >
                              Pasar a Pasante
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Panel de detalle y edición CRUD */}
        {selectedPerson && (
          <div className="xl:col-span-4 rounded-3xl bg-[#121316] text-white p-6 shadow-xl flex flex-col justify-between space-y-5">
            <div className="space-y-5">
              <div className="flex items-center gap-3.5 pb-4 border-b border-white/10">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#F05A28] text-xl font-black text-white">
                  {selectedPerson.name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-orange-300">
                    {selectedPerson.kind === "lider"
                      ? "Líder / Supervisor"
                      : "Pasante"}
                  </span>
                  <h3 className="text-lg font-black truncate">
                    {selectedPerson.name}
                  </h3>
                  <p className="text-xs text-neutral-400 truncate">
                    {selectedPerson.email}
                  </p>
                </div>
              </div>

              {/* Editar nombre si es pasante */}
              {selectedPerson.kind === "pasante" && selectedPerson.rawPasante && (
                <div className="space-y-2">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                    Editar nombre
                  </label>
                  <div className="flex gap-2">
                    <input
                      value={editName || selectedPerson.name}
                      onChange={(e) => setEditName(e.target.value)}
                      className="flex-1 rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-xs text-white outline-none focus:border-[#F05A28]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!editName.trim()) return;
                        AdminStateService.updatePasanteDetails(
                          selectedPerson.id,
                          { name: editName.trim() },
                        );
                        flash("Nombre actualizado en vivo.");
                      }}
                      className="rounded-xl bg-white/15 px-3 py-2 text-xs font-bold hover:bg-white/25 cursor-pointer"
                    >
                      Guardar
                    </button>
                  </div>
                </div>
              )}

              {/* Asignar Departamento */}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-1.5">
                  Departamento asignado (Super Admin)
                </label>
                <select
                  value={selectedPerson.department}
                  onChange={(e) => {
                    const dept = e.target.value;
                    if (selectedPerson.kind === "pasante") {
                      AdminStateService.assignPasanteDepartment(
                        selectedPerson.id,
                        dept,
                        "Plataforma Onboarding",
                      );
                    } else {
                      AdminStateService.assignLeaderDepartment(
                        selectedPerson.id,
                        dept,
                      );
                    }
                    flash(`Departamento actualizado a "${dept}" en vivo.`);
                  }}
                  className="w-full rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-xs font-semibold text-white outline-none focus:border-[#F05A28]"
                >
                  <option value="Sin asignar" className="text-[#121316]">
                    Sin asignar (Bloqueado)
                  </option>
                  {selectedPerson.kind === "lider" && (
                    <option
                      value="Todos los departamentos"
                      className="text-[#121316]"
                    >
                      Todos los departamentos
                    </option>
                  )}
                  {departments.map((d) => (
                    <option key={d} value={d} className="text-[#121316]">
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              {selectedPerson.kind === "pasante" && selectedPerson.rawPasante && (
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-3 text-center">
                    <p className="text-lg font-black">
                      {selectedPerson.rawPasante.modulesCompleted}/8
                    </p>
                    <p className="text-[10px] text-neutral-400">Módulos</p>
                  </div>
                  <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-3 text-center">
                    <p className="text-lg font-black">
                      {selectedPerson.rawPasante.overallPercent}%
                    </p>
                    <p className="text-[10px] text-neutral-400">Avance</p>
                  </div>
                </div>
              )}
            </div>

            {/* Acciones CRUD */}
            <div className="pt-4 border-t border-white/10 space-y-2.5">
              {selectedPerson.kind === "pasante" ? (
                <button
                  type="button"
                  onClick={() => {
                    AdminStateService.convertPasanteToLeader(
                      selectedPerson.id,
                      selectedPerson.department,
                    );
                    flash(`${selectedPerson.name} asignado como Líder en vivo.`);
                  }}
                  className="w-full rounded-xl bg-[#F05A28] py-2.5 px-3 text-xs font-bold text-white hover:bg-[#E04D1B] cursor-pointer"
                >
                  Convertir en Líder / Supervisor
                </button>
              ) : (
                <div className="space-y-2">
                  {selectedPerson.status === "bloqueado" && (
                    <button
                      type="button"
                      onClick={() => {
                        if (
                          !selectedPerson.department ||
                          selectedPerson.department === "Sin asignar"
                        ) {
                          flash(
                            `Primero selecciona un departamento arriba para ${selectedPerson.name}.`
                          );
                          return;
                        }
                        void AdminStateService.approveLeader(
                          selectedPerson.id,
                          selectedPerson.department,
                        );
                        flash(
                          `Permisos de líder aprobados para ${selectedPerson.name}.`,
                        );
                      }}
                      className="w-full rounded-xl bg-emerald-600 py-2.5 px-3 text-xs font-bold text-white hover:bg-emerald-500 cursor-pointer"
                    >
                      Aprobar permisos de Líder
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      AdminStateService.convertLeaderToPasante(
                        selectedPerson.id,
                      );
                      flash(
                        `${selectedPerson.name} cambiado a Pasante en vivo.`,
                      );
                    }}
                    className="w-full rounded-xl bg-[#F05A28] py-2.5 px-3 text-xs font-bold text-white hover:bg-[#E04D1B] cursor-pointer"
                  >
                    Pasar a Pasante (en vivo)
                  </button>
                </div>
              )}

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (selectedPerson.kind === "pasante") {
                      AdminStateService.toggleBlockPasante(selectedPerson.id);
                    } else {
                      AdminStateService.toggleLeaderStatus(selectedPerson.id);
                    }
                    flash("Estado actualizado en vivo.");
                  }}
                  className="flex-1 rounded-xl border border-white/15 bg-white/10 py-2 px-3 text-xs font-bold text-white hover:bg-white/20 cursor-pointer"
                >
                  {selectedPerson.status === "bloqueado"
                    ? "Desbloquear"
                    : "Bloquear"}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (selectedPerson.kind === "pasante") {
                      AdminStateService.deletePasante(selectedPerson.id);
                    } else {
                      AdminStateService.deleteLeader(selectedPerson.id);
                    }
                    flash(`${selectedPerson.name} eliminado del sistema.`);
                  }}
                  className="flex-1 rounded-xl border border-red-500/40 bg-red-600/20 py-2 px-3 text-xs font-bold text-red-300 hover:bg-red-600 hover:text-white cursor-pointer"
                >
                  Eliminar
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Modal Agregar Persona */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/70 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-[#EAE5DB] bg-[#FAF7F2] p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-extrabold text-[#121316]">
                Agregar nueva persona
              </h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="text-neutral-400 hover:text-neutral-700 cursor-pointer"
              >
                <MaterialIcon name="close" size={20} />
              </button>
            </div>
            <form onSubmit={handleCreatePerson} className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-bold uppercase text-[#121316] mb-1">
                  Nombre completo
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Ej: Daniel Rodríguez"
                  className="w-full rounded-xl border border-[#E5DFD5] bg-white py-2 px-3 text-xs outline-none focus:border-[#F05A28]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase text-[#121316] mb-1">
                  Correo electrónico
                </label>
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="daniel@deinsaglobal.com"
                  className="w-full rounded-xl border border-[#E5DFD5] bg-white py-2 px-3 text-xs outline-none focus:border-[#F05A28]"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-[#121316] mb-1">
                    Rol
                  </label>
                  <select
                    value={newRole}
                    onChange={(e) =>
                      setNewRole(e.target.value as "pasante" | "lider")
                    }
                    className="w-full rounded-xl border border-[#E5DFD5] bg-white py-2 px-3 text-xs font-semibold outline-none focus:border-[#F05A28]"
                  >
                    <option value="pasante">Pasante</option>
                    <option value="lider">Líder / Supervisor</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-[#121316] mb-1">
                    Departamento
                  </label>
                  <select
                    value={newDept}
                    onChange={(e) => setNewDept(e.target.value)}
                    className="w-full rounded-xl border border-[#E5DFD5] bg-white py-2 px-3 text-xs font-semibold outline-none focus:border-[#F05A28]"
                  >
                    <option value="Sin asignar">Sin asignar</option>
                    {departments.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 rounded-xl border border-neutral-300 bg-white py-2 text-xs font-bold text-neutral-700 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 rounded-xl bg-[#F05A28] py-2 text-xs font-bold text-white shadow-md hover:bg-[#E04D1B] cursor-pointer"
                >
                  Guardar persona
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
