import LegalPage from '@/components/ui/LegalPage';

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of service"
      sections={[
        ['Using our store', 'By placing an order you agree to provide accurate information and to use the store lawfully.'],
        ['Orders & payment', 'Prices are shown in USD. An order is confirmed once payment is successfully processed.'],
        ['Returns', 'Items can be returned within 30 days of delivery in their original condition for a full refund.'],
      ]}
    />
  );
}
