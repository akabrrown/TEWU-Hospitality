import { PolicyLayout } from "@/components/ui/policy-layout";

export default function TermsPage() {
  return (
    <PolicyLayout title="Accommodation Terms & Conditions">
      <p><strong>1. Scope.</strong> Accommodation at Tewu Hospitality is offered per academic year and semester. Bookings do not renew automatically; a fresh application is required each period.</p>
      <p><strong>2. Individual Bed Allocation.</strong> Each approved resident is allocated a specific numbered bed. Management may reassign beds for operational, safety, or maintenance reasons with notice.</p>
      <p><strong>3. Fees &amp; Price Snapshot.</strong> Fees depend on room category and are shown in Ghana cedis (GH₵) before applying. The fee frozen onto your invoice at approval is the fee payable for that period.</p>
      <p><strong>4. Two-Stage Payment Approval.</strong> Online Mobile Money/card payments and offline cash/bank transfers all enter a management approval queue. Only management-approved payments reduce your balance and generate an official QR receipt.</p>
      <p><strong>5. Check-in &amp; Condition.</strong> Check-in requires a confirmed bed allocation, verified documents, and the minimum payment threshold. Room condition is documented at check-in and check-out.</p>
      <p><strong>6. Governing Law.</strong> These terms are governed by the laws of the Republic of Ghana.</p>
    </PolicyLayout>
  );
}
