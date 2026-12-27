import { PolicyLayout } from "@/components/ui/policy-layout";

export default function PrivacyPage() {
  return (
    <PolicyLayout title="Privacy Notice">
      <p>Tewu Hospitality processes student, guardian, visitor, and staff data strictly to manage accommodation, verify payments, maintain hostel security, and meet accounting obligations under Ghana&apos;s Data Protection Act, 2012 (Act 843).</p>
      <p><strong>Role-Limited Access.</strong> Porters only see room, bed, and resident names. They cannot access payment records or ID files. Payment card and Mobile Money credentials are processed by our licensed gateway and never stored by Tewu Hospitality.</p>
      <p><strong>Retention.</strong> Financial records and receipts are retained for at least 6 years. Identification documents and visitor logs (storing only the last 4 ID characters) are scheduled for erasure 12 months after check-out unless a dispute is open.</p>
      <p><strong>Your Rights.</strong> Signed-in users can submit access, correction, objection, or account deletion requests directly from their Privacy settings.</p>
    </PolicyLayout>
  );
}
