/// <reference types="vite/client" />

export const PROGRAM_ID = import.meta.env.VITE_PROGRAM_ID as string;
export const RPC_URL    = import.meta.env.VITE_RPC_URL    as string;

if (!PROGRAM_ID) throw new Error('VITE_PROGRAM_ID is not set');
if (!RPC_URL)    throw new Error('VITE_RPC_URL is not set');
