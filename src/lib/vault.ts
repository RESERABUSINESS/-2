import type { ItemType, Karat } from '@/core';
import { requireSupabase } from './supabase';

export interface VaultItem {
  id: string;
  title: string | null;
  karat: Karat;
  item_type: ItemType;
  total_weight_g: number;
  stone_weight_g: number;
  purchase_price: number | null;
  purchase_date: string | null;
  shop_name: string | null;
  item_photo_path: string | null;
  invoice_photo_path: string | null;
  created_at: string;
}

const num = (r: any): VaultItem => ({
  ...r,
  total_weight_g: Number(r.total_weight_g),
  stone_weight_g: Number(r.stone_weight_g),
  purchase_price: r.purchase_price === null ? null : Number(r.purchase_price),
});

export async function listVault(): Promise<VaultItem[]> {
  const { data, error } = await requireSupabase().from('vault_items').select('*').order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map(num);
}

export async function getVaultItem(id: string): Promise<VaultItem | null> {
  const { data, error } = await requireSupabase().from('vault_items').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return data ? num(data) : null;
}

export type NewVaultItem = Omit<VaultItem, 'id' | 'created_at'>;

export async function addVaultItem(item: NewVaultItem): Promise<void> {
  const { error } = await requireSupabase().from('vault_items').insert(item);
  if (error) throw error;
}

export async function deleteVaultItem(item: VaultItem): Promise<void> {
  const sb = requireSupabase();
  const { error } = await sb.from('vault_items').delete().eq('id', item.id);
  if (error) throw error;
  const paths = [item.item_photo_path, item.invoice_photo_path].filter((p): p is string => !!p);
  if (paths.length) await sb.storage.from('private').remove(paths);
}
