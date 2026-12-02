-- BITA's quotations group charges under headings ("A. Forged Shafts", "B. Copper Short Circuiting
-- Rings", "Common Charges") and cite an earlier letter ("Ref: Our earlier Letter 025-2026 dtd. 03.07.2026").
-- Both columns are optional; existing quotations print as before.
alter table public.quotations add column if not exists reference text;
alter table public.quotation_items add column if not exists section text;

comment on column public.quotations.reference is 'Printed as "Ref: ..." under the subject, e.g. Our earlier Letter 025-2026 dtd. 03.07.2026';
comment on column public.quotation_items.section is 'Heading the item is printed under, e.g. Forged Shafts or Common Charges';
