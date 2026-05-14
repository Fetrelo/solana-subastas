import * as anchor from "@coral-xyz/anchor";
import { BN, Program } from "@coral-xyz/anchor";
import { expect } from "chai";
import { Keypair, PublicKey } from "@solana/web3.js";
import { Subastas } from "../target/types/subastas";

describe("subastas", () => {
  anchor.setProvider(anchor.AnchorProvider.env());
  const provider = anchor.getProvider() as anchor.AnchorProvider;
  const program = anchor.workspace.subastas as Program<Subastas>;

  const toBN = (n: number) => new BN(n);

  const getSubastaPda = (id: BN): [PublicKey, number] =>
    PublicKey.findProgramAddressSync(
      [Buffer.from("subasta"), id.toArrayLike(Buffer, "le", 8)],
      program.programId
    );

  const getPujaPda = (subasta: PublicKey, idPuja: BN): [PublicKey, number] =>
    PublicKey.findProgramAddressSync(
      [Buffer.from("puja"), subasta.toBuffer(), idPuja.toArrayLike(Buffer, "le", 8)],
      program.programId
    );

  const expectAnchorError = (error: unknown, code: string) => {
    const errString = JSON.stringify(error);
    expect(errString).to.contain(code);
  };

  const airdrop = async (pk: PublicKey) => {
    const sig = await provider.connection.requestAirdrop(pk, 2 * anchor.web3.LAMPORTS_PER_SOL);
    await provider.connection.confirmTransaction(sig, "confirmed");
  };

  const nowSec = () => Math.floor(Date.now() / 1000);

  it("crea subasta y persiste campos", async () => {
    const id = toBN(1);
    const [subastaPda] = getSubastaPda(id);
    const now = nowSec();

    await program.methods
      .crearSubasta(
        id,
        "Subasta Demo",
        "Subasta de prueba",
        toBN(1000),
        toBN(now),
        toBN(now + 3600)
      )
      .accounts({
        subasta: subastaPda,
        user: provider.wallet.publicKey,
      })
      .rpc();

    const subasta = await program.account.subasta.fetch(subastaPda);
    expect(subasta.id.toNumber()).to.equal(1);
    expect(subasta.nombre).to.equal("Subasta Demo");
    expect(subasta.descripcion).to.equal("Subasta de prueba");
    expect(subasta.importeMinimo.toNumber()).to.equal(1000);
    expect(subasta.estado.toNumber()).to.equal(0);
    expect(subasta.creador.toBase58()).to.equal(provider.wallet.publicKey.toBase58());
    expect(subasta.importeGanador.toNumber()).to.equal(1000);
  });

  it("inicia subasta y falla si no es creador", async () => {
    const id = toBN(2);
    const [subastaPda] = getSubastaPda(id);
    const intruder = Keypair.generate();
    const now = nowSec();

    await airdrop(intruder.publicKey);

    await program.methods
      .crearSubasta(id, "Subasta 2", "Descripcion 2", toBN(500), toBN(now), toBN(now + 3600))
      .accounts({
        subasta: subastaPda,
        user: provider.wallet.publicKey,
      })
      .rpc();

    try {
      await program.methods
        .iniciarSubasta(id)
        .accounts({
          subasta: subastaPda,
          creador: intruder.publicKey,
        })
        .signers([intruder])
        .rpc();
      expect.fail("Debio fallar por no ser creador");
    } catch (error) {
      expectAnchorError(error, "NoEresCreador");
    }

    await program.methods
      .iniciarSubasta(id)
      .accounts({
        subasta: subastaPda,
        creador: provider.wallet.publicKey,
      })
      .rpc();

    const subasta = await program.account.subasta.fetch(subastaPda);
    expect(subasta.estado.toNumber()).to.equal(1);
  });

  it("actualiza ganador con puja mayor", async () => {
    const idSubasta = toBN(3);
    const idPuja = toBN(1);
    const [subastaPda] = getSubastaPda(idSubasta);
    const [pujaPda] = getPujaPda(subastaPda, idPuja);
    const bidder = Keypair.generate();
    const now = nowSec();

    await airdrop(bidder.publicKey);

    await program.methods
      .crearSubasta(idSubasta, "Subasta 3", "Descripcion 3", toBN(100), toBN(now), toBN(now + 3600))
      .accounts({
        subasta: subastaPda,
        user: provider.wallet.publicKey,
      })
      .rpc();

    await program.methods
      .iniciarSubasta(idSubasta)
      .accounts({
        subasta: subastaPda,
        creador: provider.wallet.publicKey,
      })
      .rpc();

    await program.methods
      .crearPuja(idSubasta, idPuja, toBN(300), toBN(now + 10))
      .accounts({
        subasta: subastaPda,
        puja: pujaPda,
        user: bidder.publicKey,
      })
      .signers([bidder])
      .rpc();

    const subasta = await program.account.subasta.fetch(subastaPda);
    const puja = await program.account.puja.fetch(pujaPda);
    expect(subasta.ganador.toBase58()).to.equal(bidder.publicKey.toBase58());
    expect(subasta.importeGanador.toNumber()).to.equal(300);
    expect(puja.importePuja.toNumber()).to.equal(300);
    expect(puja.pk.toBase58()).to.equal(bidder.publicKey.toBase58());
  });

  it("rechaza puja menor al importe ganador", async () => {
    const idSubasta = toBN(4);
    const [subastaPda] = getSubastaPda(idSubasta);
    const bidder1 = Keypair.generate();
    const bidder2 = Keypair.generate();
    const now = nowSec();

    await airdrop(bidder1.publicKey);
    await airdrop(bidder2.publicKey);

    await program.methods
      .crearSubasta(idSubasta, "Subasta 4", "Descripcion 4", toBN(200), toBN(now), toBN(now + 3600))
      .accounts({
        subasta: subastaPda,
        user: provider.wallet.publicKey,
      })
      .rpc();

    await program.methods
      .iniciarSubasta(idSubasta)
      .accounts({
        subasta: subastaPda,
        creador: provider.wallet.publicKey,
      })
      .rpc();

    const [puja1Pda] = getPujaPda(subastaPda, toBN(1));
    await program.methods
      .crearPuja(idSubasta, toBN(1), toBN(600), toBN(now + 10))
      .accounts({
        subasta: subastaPda,
        puja: puja1Pda,
        user: bidder1.publicKey,
      })
      .signers([bidder1])
      .rpc();

    const [puja2Pda] = getPujaPda(subastaPda, toBN(2));
    try {
      await program.methods
        .crearPuja(idSubasta, toBN(2), toBN(500), toBN(now + 11))
        .accounts({
          subasta: subastaPda,
          puja: puja2Pda,
          user: bidder2.publicKey,
        })
        .signers([bidder2])
        .rpc();
      expect.fail("Debio fallar por puja menor");
    } catch (error) {
      expectAnchorError(error, "PujaMenorAImporteGanador");
    }
  });

  it("rechaza puja despues de fecha_fin", async () => {
    const idSubasta = toBN(5);
    const [subastaPda] = getSubastaPda(idSubasta);
    const bidder = Keypair.generate();
    const now = nowSec();

    await airdrop(bidder.publicKey);

    await program.methods
      .crearSubasta(idSubasta, "Subasta 5", "Descripcion 5", toBN(100), toBN(now), toBN(now + 5))
      .accounts({
        subasta: subastaPda,
        user: provider.wallet.publicKey,
      })
      .rpc();

    await program.methods
      .iniciarSubasta(idSubasta)
      .accounts({
        subasta: subastaPda,
        creador: provider.wallet.publicKey,
      })
      .rpc();

    const [pujaPda] = getPujaPda(subastaPda, toBN(1));
    try {
      await program.methods
        .crearPuja(idSubasta, toBN(1), toBN(150), toBN(now + 8))
        .accounts({
          subasta: subastaPda,
          puja: pujaPda,
          user: bidder.publicKey,
        })
        .signers([bidder])
        .rpc();
      expect.fail("Debio fallar por subasta finalizada por fecha");
    } catch (error) {
      expectAnchorError(error, "SubastaYaFinalizada");
    }
  });

  it("finaliza subasta con estado 2", async () => {
    const id = toBN(6);
    const [subastaPda] = getSubastaPda(id);
    const now = nowSec();

    await program.methods
      .crearSubasta(id, "Subasta 6", "Descripcion 6", toBN(100), toBN(now), toBN(now + 5))
      .accounts({
        subasta: subastaPda,
        user: provider.wallet.publicKey,
      })
      .rpc();

    await program.methods
      .iniciarSubasta(id)
      .accounts({
        subasta: subastaPda,
        creador: provider.wallet.publicKey,
      })
      .rpc();

    await program.methods
      .finalizarSubasta(id, toBN(now + 6))
      .accounts({
        subasta: subastaPda,
        creador: provider.wallet.publicKey,
      })
      .rpc();

    const subasta = await program.account.subasta.fetch(subastaPda);
    expect(subasta.estado.toNumber()).to.equal(2);
  });
});
