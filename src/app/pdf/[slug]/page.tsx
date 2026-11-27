import { notFound } from "next/navigation";
import { PdfSalesView } from "@/components/pdf/PdfSalesView";
import { FREE_MINI_PDF, getPdfBySlug, PDF_PLAYBOOKS } from "@/data/catalog";

export function generateStaticParams() {
  return [...PDF_PLAYBOOKS, FREE_MINI_PDF].map((pdf) => ({ slug: pdf.slug }));
}

export default async function PdfDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const pdf = getPdfBySlug(slug);
  if (!pdf) notFound();
  return <PdfSalesView pdf={pdf} />;
}
