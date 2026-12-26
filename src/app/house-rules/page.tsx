import { PolicyLayout } from "@/components/ui/policy-layout";

export default function HouseRulesPage() {
  return (
    <PolicyLayout title="Hostel House Rules">
      <p><strong>Visiting Hours:</strong> 08:00 to 20:00 daily. Every visitor must be logged by the desk porter with a valid ID (only the last 4 characters are recorded) and host student confirmation.</p>
      <p><strong>Room Care &amp; Safety:</strong> Residents must maintain room fittings, report faults promptly via the Maintenance screen, and comply with fire and electrical safety standards.</p>
      <p><strong>Keys &amp; Access:</strong> Key handover is logged at check-in and check-out. Lost keys incur replacement charges posted to the student invoice for management approval.</p>
    </PolicyLayout>
  );
}
