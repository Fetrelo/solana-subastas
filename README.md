# Solana Subastas (Anchor + Next.js)

Proyecto de subastas en Solana con:

- Smart contract en Rust usando Anchor (`subastas/`)
- Tests TypeScript con Mocha/Chai (`subastas/tests/`)
- Frontend en Next.js + Tailwind (`front/`)

## Estructura

```text
solana-subasta/
├── subastas/   # Programa Anchor + tests
└── front/      # UI Next.js
```

## Requisitos

- Rust + Cargo
- Solana CLI
- Anchor CLI
- Node.js 20+

## 1) Backend Anchor

### Compilar programa

```bash
cd subastas
cargo build-sbf --manifest-path programs/subastas/Cargo.toml --sbf-out-dir target/deploy
anchor build
```

### Correr tests

```bash
cd subastas
anchor test --skip-build
```

Notas:
- `anchor test` usa `npm run test:anchor` configurado en `Anchor.toml`.
- Si cambias el programa, recompila primero con `cargo build-sbf` o `anchor build`.

### Deploy local/devnet

```bash
cd subastas
anchor deploy
```

Para devnet, actualiza `cluster` en `subastas/Anchor.toml` y configura wallet:

```bash
solana config set --url https://api.devnet.solana.com
solana airdrop 2
```

## 2) Frontend

### Instalar y levantar

```bash
cd front
npm install
npm run dev
```

Frontend por defecto en:

- `http://localhost:3000`

Variables útiles (`front/.env.local`):

```bash
NEXT_PUBLIC_SOLANA_CLUSTER=localnet
NEXT_PUBLIC_SOLANA_RPC_URL=http://127.0.0.1:8899
```

## 3) Flujo recomendado en local

Terminal 1 (validator):

```bash
solana-test-validator
```

Terminal 2 (programa/tests):

```bash
cd subastas
anchor test --skip-build
```

Terminal 3 (frontend):

```bash
cd front
npm run dev
```

## Funcionalidad implementada

- Crear subasta
- Iniciar subasta (solo creador)
- Crear puja (solo si supera la mejor y antes de `fecha_fin`)
- Finalizar subasta (solo creador y tras `fecha_fin`)
- Selección automática de ganador por importe más alto
