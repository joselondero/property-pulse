-- ============================================
-- Property Pulse — Migration: Add destacada & accion columns
-- ============================================
-- Run this SQL in your Supabase SQL Editor
-- (Dashboard → SQL Editor → New Query)

ALTER TABLE public.properties ADD COLUMN IF NOT EXISTS destacada TEXT DEFAULT 'no';
ALTER TABLE public.properties ADD COLUMN IF NOT EXISTS accion TEXT DEFAULT 'crear';
