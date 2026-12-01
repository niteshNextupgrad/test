import LegalPage from '@/components/ui/LegalPage';

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy policy"
      sections={[
        ['Information we collect', 'We collect the details you give us when you create an account, place an order or contact support, such as your name, email, address and order history.'],
        ['How we use it', 'Your information is used to process orders, provide support and, with your consent, send updates about new products and offers.'],
        ['Your rights', 'You can access, correct or delete your personal data at any time by contacting support@mystore.com.'],
      ]}
    />
  );
}
