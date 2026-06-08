# Tormenta20 App — Estrutura do Projeto

```
tormenta20/
├── prisma/
│   ├── schema.prisma          # Schema completo do banco
│   └── seed.ts                # Dados iniciais (raças, classes, itens)
│
├── src/
│   ├── app/                   # Next.js App Router
│   │   ├── layout.tsx
│   │   ├── page.tsx            # Dashboard / lista de personagens
│   │   ├── characters/
│   │   │   ├── new/
│   │   │   │   └── page.tsx    # Wizard de criação passo-a-passo
│   │   │   └── [id]/
│   │   │       └── page.tsx    # Ficha do personagem
│   │   ├── admin/
│   │   │   └── page.tsx        # Painel admin (protegido)
│   │   └── api/
│   │       ├── characters/
│   │       │   ├── route.ts    # GET lista / POST cria
│   │       │   ├── [id]/
│   │       │   │   └── route.ts # GET / PUT / DELETE personagem
│   │       │   └── inventory/
│   │       │       └── [itemId]/route.ts # PATCH equipa/desequipa
│   │       ├── races/
│   │       │   └── route.ts    # CRUD raças
│   │       ├── classes/
│   │       │   └── route.ts    # CRUD classes
│   │       └── items/
│   │           └── route.ts    # CRUD itens
│   │
│   ├── components/
│   │   ├── character-sheet/
│   │   │   ├── CharacterSheet.tsx  # Componente principal (drag-and-drop)
│   │   │   ├── AttributeCard.tsx
│   │   │   ├── EquipmentSlot.tsx
│   │   │   ├── InventoryList.tsx
│   │   │   └── HpTracker.tsx
│   │   ├── admin/
│   │   │   └── AdminPanel.tsx      # CRUD sem código
│   │   └── ui/
│   │       ├── Button.tsx
│   │       ├── Input.tsx
│   │       └── Modal.tsx
│   │
│   ├── hooks/
│   │   └── useCharacterStats.ts    # Hook reativo principal
│   │
│   ├── lib/
│   │   ├── supabase/
│   │   │   ├── client.ts           # Supabase browser client
│   │   │   ├── server.ts           # Supabase server client
│   │   │   └── prisma.ts           # Singleton do Prisma
│   │   └── utils/
│   │       └── character-calculator.ts  # Motor de cálculo (puro)
│   │
│   ├── store/
│   │   └── character-store.ts      # Zustand store
│   │
│   └── types/
│       └── index.ts                # Todos os tipos TypeScript
│
├── package.json
└── .env.local                      # Variáveis de ambiente
```

## Setup Rápido

### 1. Clone e instale
```bash
git clone <repo>
cd tormenta20
npm install
```

### 2. Variáveis de ambiente
```env
# .env.local
DATABASE_URL="postgresql://postgres:[SENHA]@db.[PROJECT].supabase.co:5432/postgres?pgbouncer=true"
DIRECT_URL="postgresql://postgres:[SENHA]@db.[PROJECT].supabase.co:5432/postgres"
NEXT_PUBLIC_SUPABASE_URL="https://[PROJECT].supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="[ANON_KEY]"
```

### 3. Banco de dados
```bash
npm run db:generate   # Gera o Prisma Client
npm run db:push       # Cria as tabelas no Supabase
npm run db:seed       # Popula com dados iniciais
```

### 4. Desenvolvimento
```bash
npm run dev   # http://localhost:3000
```

## Fluxo de Reatividade

```
Usuário equipa item (drag-and-drop)
    ↓
useInventoryActions.equipItem()
    ↓
useCharacterStore.updateInventory()   ← Zustand (immer)
    ↓
CharacterSheet re-render              ← React detecta mudança no store
    ↓
useCharacterStats() → useMemo()       ← Recalcula apenas quando necessário
    ↓
computeCharacterStats()               ← Função pura, sem side effects
    ↓
UI atualizada instantaneamente        ← Zero latência percebida
    ↓ (background)
fetch PATCH /api/characters/inventory/[id]  ← Persiste no banco
```

## Row Level Security (Supabase)

Adicione no Supabase Dashboard → SQL Editor:

```sql
-- Personagens: apenas o dono pode ver/editar
ALTER TABLE characters ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can CRUD their own characters"
ON characters FOR ALL
USING (auth.uid() = user_id);

-- Admin: acesso total a raças/classes/itens
CREATE POLICY "Admin can manage races"
ON races FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM auth.users
    WHERE auth.uid() = id
    AND raw_user_meta_data->>'role' = 'admin'
  )
);
```
