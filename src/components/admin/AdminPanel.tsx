"use client";
// ============================================================
// PAINEL ADMINISTRATIVO — CRUD sem código
// Gerencia Raças, Classes e Itens via formulários dinâmicos.
// Protegido por middleware de autenticação (role: admin).
// ============================================================

import React, { useState } from "react";
import type { Race, Class, Item } from "../../types";

type EntityType = "races" | "classes" | "items";

// O painel é um CRUD genérico sobre as três entidades, então o estado guarda a
// união delas — não `any`. `AdminEntity` é o que vem da API; `AdminFormData` é o
// formulário dinâmico, cujos campos variam por entidade — o valor é o que um
// <input>/<select>/<textarea> sabe carregar, que é mais estreito que `any` e
// ainda assim honesto sobre a forma variável. Os campos do painel são text,
// number, select e textarea — todos controlados por string ou número.
type AdminEntity = (Race | Class | Item) & { id: string };
type AdminFieldValue = string | number | null;
type AdminFormData = Record<string, AdminFieldValue>;

// A entidade vinda da API tem campos aninhados (arrays, objetos) que o
// formulário plano não edita; esta função achata para o que os inputs aceitam,
// em vez de empurrar a entidade inteira com um cast.
function toFormData(entity: AdminEntity): AdminFormData {
  const out: AdminFormData = {};
  for (const [k, v] of Object.entries(entity)) {
    if (v === null || typeof v === "string" || typeof v === "number") {
      out[k] = v as AdminFieldValue;
    }
  }
  return out;
}

// Campos dos formulários por entidade
const FORM_FIELDS: Record<EntityType, { key: string; label: string; type: string }[]> = {
  races: [
    { key: "name",             label: "Nome",            type: "text"   },
    { key: "description",      label: "Descrição",       type: "textarea"},
    { key: "strBonus",         label: "Bônus Força",     type: "number" },
    { key: "dexBonus",         label: "Bônus Destreza",  type: "number" },
    { key: "conBonus",         label: "Bônus Constituição", type: "number"},
    { key: "intBonus",         label: "Bônus Inteligência", type: "number"},
    { key: "wisBonus",         label: "Bônus Sabedoria", type: "number" },
    { key: "chaBonus",         label: "Bônus Carisma",   type: "number" },
    { key: "supplementSource", label: "Suplemento",      type: "text"   },
  ],
  classes: [
    { key: "name",             label: "Nome",            type: "text"   },
    { key: "description",      label: "Descrição",       type: "textarea"},
    { key: "hitDie",           label: "Dado de Vida",    type: "select" },
    { key: "primaryAttribute", label: "Atributo Principal", type: "select"},
    { key: "supplementSource", label: "Suplemento",      type: "text"   },
  ],
  items: [
    { key: "name",             label: "Nome",            type: "text"   },
    { key: "description",      label: "Descrição",       type: "textarea"},
    { key: "itemType",         label: "Tipo",            type: "select" },
    { key: "equipmentSlot",    label: "Slot de Equipamento", type: "select"},
    { key: "strBonus",         label: "Bônus Força",     type: "number" },
    { key: "dexBonus",         label: "Bônus Destreza",  type: "number" },
    { key: "conBonus",         label: "Bônus Constituição", type: "number"},
    { key: "acBonus",          label: "Bônus CA",        type: "number" },
    { key: "attackBonus",      label: "Bônus Ataque",    type: "number" },
    { key: "damageDice",       label: "Dado de Dano",    type: "text"   },
    { key: "supplementSource", label: "Suplemento",      type: "text"   },
  ],
};

const SELECT_OPTIONS: Record<string, { value: string; label: string }[]> = {
  hitDie: [
    { value: "d6",  label: "d6"  },
    { value: "d8",  label: "d8"  },
    { value: "d10", label: "d10" },
    { value: "d12", label: "d12" },
  ],
  primaryAttribute: [
    { value: "str", label: "Força"        },
    { value: "dex", label: "Destreza"     },
    { value: "con", label: "Constituição" },
    { value: "int", label: "Inteligência" },
    { value: "wis", label: "Sabedoria"    },
    { value: "cha", label: "Carisma"      },
  ],
  itemType: [
    { value: "weapon",     label: "Arma"       },
    { value: "armor",      label: "Armadura"   },
    { value: "accessory",  label: "Acessório"  },
    { value: "consumable", label: "Consumível" },
    { value: "misc",       label: "Misc"       },
  ],
  equipmentSlot: [
    { value: "mainHand",  label: "Mão Principal"  },
    { value: "offHand",   label: "Mão Secundária" },
    { value: "armor",     label: "Armadura"       },
    { value: "head",      label: "Cabeça"         },
    { value: "neck",      label: "Pescoço"        },
    { value: "ringLeft",  label: "Anel Esquerdo"  },
    { value: "ringRight", label: "Anel Direito"   },
    { value: "gloves",    label: "Luvas"          },
    { value: "belt",      label: "Cinto"          },
    { value: "boots",     label: "Botas"          },
  ],
};

export function AdminPanel() {
  const [activeTab, setActiveTab] = useState<EntityType>("races");
  const [entities, setEntities] = useState<Record<EntityType, AdminEntity[]>>({
    races: [], classes: [], items: [],
  });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<AdminFormData>({});
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; msg: string } | null>(null);

  const ENTITY_LABELS: Record<EntityType, string> = {
    races: "Raças", classes: "Classes", items: "Itens",
  };

  function openNew() {
    setEditingId(null);
    setFormData({});
    setIsFormOpen(true);
  }

  function openEdit(entity: AdminEntity) {
    setEditingId(entity.id);
    setFormData(toFormData(entity));
    setIsFormOpen(true);
  }

  async function handleSave() {
    setIsSaving(true);
    try {
      const method = editingId ? "PUT" : "POST";
      const url = editingId
        ? `/api/${activeTab}/${editingId}`
        : `/api/${activeTab}`;

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (!res.ok) throw new Error("Erro ao salvar");

      const saved = await res.json();
      setEntities((prev) => ({
        ...prev,
        [activeTab]: editingId
          ? prev[activeTab].map((e) => (e.id === editingId ? saved : e))
          : [...prev[activeTab], saved],
      }));

      setIsFormOpen(false);
      setFeedback({ type: "success", msg: "Salvo com sucesso!" });
      setTimeout(() => setFeedback(null), 3000);
    } catch {
      setFeedback({ type: "error", msg: "Erro ao salvar. Tente novamente." });
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Confirmar exclusão?")) return;
    await fetch(`/api/${activeTab}/${id}`, { method: "DELETE" });
    setEntities((prev) => ({
      ...prev,
      [activeTab]: prev[activeTab].filter((e) => e.id !== id),
    }));
  }

  return (
    <div className="min-h-screen bg-canvas p-6">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-2xl font-bold text-ink mb-6">
          Painel Admin — Tormenta20
        </h1>

        {/* Feedback */}
        {feedback && (
          <div
            className={`mb-4 px-4 py-3 rounded text-sm ${
              feedback.type === "success"
                ? "bg-ok/10 text-ok border border-ok/30"
                : "bg-brand/10 text-brand border border-brand/30"
            }`}
          >
            {feedback.msg}
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-2 mb-6 border-b border-line">
          {(Object.keys(ENTITY_LABELS) as EntityType[]).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 text-sm font-medium rounded-t transition-colors ${
                activeTab === tab
                  ? "bg-surface border border-b-surface border-line text-brand -mb-px"
                  : "text-inkSoft hover:text-ink"
              }`}
            >
              {ENTITY_LABELS[tab]}
            </button>
          ))}
        </div>

        {/* Tabela */}
        <div className="bg-surface rounded-lg border border-line overflow-hidden mb-4">
          <div className="flex items-center justify-between px-4 py-3 border-b border-line">
            <h2 className="font-semibold text-ink">{ENTITY_LABELS[activeTab]}</h2>
            <button
              onClick={openNew}
              className="px-3 py-1.5 bg-brand text-surface text-sm rounded hover:bg-brandDark transition-colors"
            >
              + Novo
            </button>
          </div>
          {entities[activeTab].length === 0 ? (
            <div className="p-8 text-center text-inkSoft text-sm">
              Nenhum item cadastrado. Clique em &quot;+ Novo&quot; para adicionar.
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-surface2">
                <tr>
                  <th className="text-left px-4 py-2 text-inkSoft font-medium">Nome</th>
                  <th className="text-left px-4 py-2 text-inkSoft font-medium">Suplemento</th>
                  <th className="px-4 py-2"></th>
                </tr>
              </thead>
              <tbody>
                {entities[activeTab].map((entity) => (
                  <tr key={entity.id} className="border-t border-line hover:bg-surface2">
                    <td className="px-4 py-3 font-medium text-ink">{entity.name}</td>
                    <td className="px-4 py-3 text-inkSoft">{entity.supplementSource}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => openEdit(entity)}
                        className="text-brand hover:underline mr-3 text-xs"
                      >
                        Editar
                      </button>
                      <button
                        onClick={() => handleDelete(entity.id)}
                        className="text-alert2 hover:underline text-xs"
                      >
                        Excluir
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Formulário modal */}
        {isFormOpen && (
          <div className="fixed inset-0 bg-ink/40 flex items-center justify-center z-50 p-4">
            <div className="bg-surface rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between px-6 py-4 border-b border-line">
                <h3 className="font-semibold text-ink">
                  {editingId ? "Editar" : "Novo"} {ENTITY_LABELS[activeTab].slice(0, -1)}
                </h3>
                <button
                  onClick={() => setIsFormOpen(false)}
                  className="text-inkSoft hover:text-ink text-xl"
                >
                  ×
                </button>
              </div>
              <div className="px-6 py-4 space-y-4">
                {FORM_FIELDS[activeTab].map((field) => (
                  <div key={field.key}>
                    <label className="block text-xs font-medium text-inkSoft mb-1">
                      {field.label}
                    </label>
                    {field.type === "textarea" ? (
                      <textarea
                        rows={3}
                        className="w-full border border-line rounded px-3 py-2 text-sm bg-surface2 text-ink focus:outline-none focus:ring-2 focus:ring-brand"
                        value={formData[field.key] ?? ""}
                        onChange={(e) =>
                          setFormData((p) => ({ ...p, [field.key]: e.target.value }))
                        }
                      />
                    ) : field.type === "select" ? (
                      <select
                        className="w-full border border-line rounded px-3 py-2 text-sm bg-surface2 text-ink focus:outline-none focus:ring-2 focus:ring-brand"
                        value={formData[field.key] ?? ""}
                        onChange={(e) =>
                          setFormData((p) => ({ ...p, [field.key]: e.target.value }))
                        }
                      >
                        <option value="">Selecione...</option>
                        {(SELECT_OPTIONS[field.key] ?? []).map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type={field.type}
                        className="w-full border border-line rounded px-3 py-2 text-sm bg-surface2 text-ink focus:outline-none focus:ring-2 focus:ring-brand"
                        value={formData[field.key] ?? (field.type === "number" ? 0 : "")}
                        onChange={(e) =>
                          setFormData((p) => ({
                            ...p,
                            [field.key]:
                              field.type === "number"
                                ? parseInt(e.target.value) || 0
                                : e.target.value,
                          }))
                        }
                      />
                    )}
                  </div>
                ))}
              </div>
              <div className="px-6 py-4 border-t border-line flex justify-end gap-3">
                <button
                  onClick={() => setIsFormOpen(false)}
                  className="px-4 py-2 text-sm text-inkSoft border border-line rounded hover:bg-surface2"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleSave}
                  disabled={isSaving}
                  className="px-4 py-2 text-sm bg-brand text-surface rounded hover:bg-brandDark disabled:opacity-50 transition-colors"
                >
                  {isSaving ? "Salvando..." : "Salvar"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
