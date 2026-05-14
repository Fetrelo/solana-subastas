use anchor_lang::prelude::*;

declare_id!("5LmAcSst359NJ4hvtHr5vELY8oW4JGJ4RqQiRCnzvGUR");

const ESTADO_CREADA: u64 = 0;
const ESTADO_INICIADA: u64 = 1;
const ESTADO_FINALIZADA: u64 = 2;

#[program]
pub mod subastas {
    use super::*;

    pub fn crear_subasta(
        ctx: Context<CrearSubastaContext>,
        id: u64,
        nombre: String,
        descripcion: String,
        importe_minimo: u64,
        fecha_inicio: u64,
        fecha_fin: u64,
    ) -> Result<()> {
        require!(fecha_inicio < fecha_fin, SubastasError::FechasInvalidas);

        let subasta = &mut ctx.accounts.subasta;
        subasta.id = id;
        subasta.nombre = nombre;
        subasta.descripcion = descripcion;
        subasta.importe_minimo = importe_minimo;
        subasta.fecha_inicio = fecha_inicio;
        subasta.fecha_fin = fecha_fin;
        subasta.estado = ESTADO_CREADA;
        subasta.creador = ctx.accounts.user.key();
        subasta.ganador = Pubkey::default();
        subasta.importe_ganador = importe_minimo;
        Ok(())
    }

    pub fn iniciar_subasta(ctx: Context<GestionarSubastaContext>, _id: u64) -> Result<()> {
        let subasta = &mut ctx.accounts.subasta;
        require!(
            subasta.estado == ESTADO_CREADA,
            SubastasError::SubastaYaIniciada
        );
        subasta.estado = ESTADO_INICIADA;
        Ok(())
    }

    pub fn crear_puja(
        ctx: Context<CrearPujaContext>,
        _id_subasta: u64,
        id_puja: u64,
        importe_puja: u64,
        ts: u64,
    ) -> Result<()> {
        let subasta = &mut ctx.accounts.subasta;
        require!(
            subasta.estado == ESTADO_INICIADA,
            SubastasError::SubastaNoIniciada
        );
        require!(ts < subasta.fecha_fin, SubastasError::SubastaYaFinalizada);
        require!(
            importe_puja > subasta.importe_ganador,
            SubastasError::PujaMenorAImporteGanador
        );

        subasta.ganador = ctx.accounts.user.key();
        subasta.importe_ganador = importe_puja;

        let puja = &mut ctx.accounts.puja;
        puja.id = id_puja;
        puja.subasta = subasta.key();
        puja.importe_puja = importe_puja;
        puja.ts = ts;
        puja.pk = ctx.accounts.user.key();
        Ok(())
    }

    pub fn finalizar_subasta(ctx: Context<GestionarSubastaContext>, _id: u64, ts: u64) -> Result<()> {
        let subasta = &mut ctx.accounts.subasta;
        require!(
            subasta.estado == ESTADO_INICIADA,
            SubastasError::SubastaNoIniciada
        );
        require!(ts >= subasta.fecha_fin, SubastasError::FechaFinNoAlcanzada);

        subasta.estado = ESTADO_FINALIZADA;
        Ok(())
    }
}

#[derive(Accounts)]
#[instruction(id: u64)]
pub struct CrearSubastaContext<'info> {
    #[account(
        init,
        payer = user,
        space = 8 + Subasta::INIT_SPACE,
        seeds = [b"subasta", id.to_le_bytes().as_ref()],
        bump
    )]
    pub subasta: Account<'info, Subasta>,
    #[account(mut)]
    pub user: Signer<'info>,
    pub system_program: Program<'info, System>,
    pub rent: Sysvar<'info, Rent>,
}

#[derive(Accounts)]
#[instruction(id: u64)]
pub struct GestionarSubastaContext<'info> {
    #[account(
        mut,
        seeds = [b"subasta", id.to_le_bytes().as_ref()],
        bump,
        has_one = creador @ SubastasError::NoEresCreador
    )]
    pub subasta: Account<'info, Subasta>,
    pub creador: Signer<'info>,
}

#[derive(Accounts)]
#[instruction(id_subasta: u64, id_puja: u64)]
pub struct CrearPujaContext<'info> {
    #[account(
        mut,
        seeds = [b"subasta", id_subasta.to_le_bytes().as_ref()],
        bump
    )]
    pub subasta: Account<'info, Subasta>,
    #[account(
        init,
        payer = user,
        space = 8 + Puja::INIT_SPACE,
        seeds = [b"puja", subasta.key().as_ref(), id_puja.to_le_bytes().as_ref()],
        bump
    )]
    pub puja: Account<'info, Puja>,
    #[account(mut)]
    pub user: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[account]
#[derive(InitSpace)]
pub struct Subasta {
    pub id: u64,
    #[max_len(64)]
    pub nombre: String,
    #[max_len(256)]
    pub descripcion: String,
    pub importe_minimo: u64,
    pub fecha_inicio: u64,
    pub fecha_fin: u64,
    pub estado: u64,
    pub creador: Pubkey,
    pub ganador: Pubkey,
    pub importe_ganador: u64,
}

#[account]
#[derive(InitSpace)]
pub struct Puja {
    pub id: u64,
    pub subasta: Pubkey,
    pub importe_puja: u64,
    pub ts: u64,
    pub pk: Pubkey,
}

#[error_code]
pub enum SubastasError {
    #[msg("La subasta ya ha sido iniciada")]
    SubastaYaIniciada,
    #[msg("La subasta no ha sido iniciada")]
    SubastaNoIniciada,
    #[msg("La subasta ya ha sido finalizada")]
    SubastaYaFinalizada,
    #[msg("El importe de la puja debe ser mayor al importe ganador actual")]
    PujaMenorAImporteGanador,
    #[msg("Solo el creador puede gestionar la subasta")]
    NoEresCreador,
    #[msg("Aun no se alcanza la fecha de finalizacion")]
    FechaFinNoAlcanzada,
    #[msg("Fechas invalidas para la subasta")]
    FechasInvalidas,
}
