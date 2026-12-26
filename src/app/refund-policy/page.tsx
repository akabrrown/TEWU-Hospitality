import { PolicyLayout } from "@/components/ui/policy-layout";

export default function RefundPolicyPage() {
  return (
    <PolicyLayout title="Refund, Cancellation & Deposit Policy">
      <p><strong>Rejected Payments:</strong> If a gateway payment was debited but rejected by management (e.g., mismatched reference), a refund workflow is opened automatically and requires two-person approval.</p>
      <p><strong>Cancellations &amp; Early Check-Out:</strong> Any refund request must be raised by a manager and approved by a second approver (owner or another manager) before disbursement. Reversing entries are recorded on the append-only ledger.</p>
      <p><strong>Bed Hold Expiry:</strong> Approved allocations held without reaching the minimum deposit within 48 hours are released automatically so waiting-list applicants can be offered the bed.</p>
    </PolicyLayout>
  );
}
