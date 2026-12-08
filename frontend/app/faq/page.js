
'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ChevronDown,
  HelpCircle,
  ShoppingBag,
  CreditCard,
  Truck,
  RefreshCcw,
  UserRound,
  Package,
  MessageCircle,
  ArrowRight,
} from 'lucide-react';

const faqSections = [
  {
    title: 'Orders',
    icon: ShoppingBag,
    questions: [
      {
        question: 'How can I place an order?',
        answer:
          'Browse our products, select the item you want, add it to your cart, and proceed to checkout. Enter your delivery details and complete the order.',
      },
      {
        question: 'How can I check my order status?',
        answer:
          'Log in to your account and visit My Account → Orders. You can view your order details and current status there.',
      },
      {
        question: 'Can I cancel my order?',
        answer:
          'Order cancellation depends on the current order status. Visit your Orders page to check whether cancellation is available.',
      },
    ],
  },
  {
    title: 'Payments',
    icon: CreditCard,
    questions: [
      {
        question: 'Which payment methods are available?',
        answer:
          'Available payment methods are displayed during checkout. These may include Cash on Delivery and online payment, depending on availability.',
      },
      {
        question: 'Is it safe to make online payments?',
        answer:
          'Online payments are processed through the payment options integrated into our checkout system. Never share your passwords or OTPs with anyone.',
      },
      {
        question: 'Will I receive an order confirmation?',
        answer:
          'After successfully placing an order, you can view its details in the Orders section of your account.',
      },
    ],
  },
  {
    title: 'Shipping & Delivery',
    icon: Truck,
    questions: [
      {
        question: 'How long does delivery take?',
        answer:
          'Estimated delivery information, when available, will be shown during checkout or in your order details.',
      },
      {
        question: 'Can I change my delivery address?',
        answer:
          'Please check your order status and contact support as soon as possible if you need to change the delivery address. Changes may not be possible after dispatch.',
      },
      {
        question: 'How can I track my order?',
        answer:
          'Visit My Account → Orders and open the relevant order to check its latest status.',
      },
    ],
  },
  {
    title: 'Returns & Refunds',
    icon: RefreshCcw,
    questions: [
      {
        question: 'How can I request a return?',
        answer:
          'If return requests are available for your order, you can access the return option from your order details. Eligibility depends on the applicable store policy.',
      },
      {
        question: 'How will I receive my refund?',
        answer:
          'Refund processing depends on the payment method and the status of your refund request. You can check the latest updates through your account.',
      },
      {
        question: 'Can I request a refund for any amount?',
        answer:
          'Refund amounts are reviewed based on the order and its eligible items. The final refund amount is determined by the store.',
      },
    ],
  },
  {
    title: 'Products',
    icon: Package,
    questions: [
      {
        question: 'How can I find a product?',
        answer:
          'Use the search bar, browse categories, or apply filters on the Shop page to find products.',
      },
      {
        question: 'Are product images and descriptions accurate?',
        answer:
          'We aim to provide accurate product images and descriptions. Please review the product details and specifications before placing an order.',
      },
      {
        question: 'What if a product is out of stock?',
        answer:
          'Products that are unavailable cannot be purchased until stock becomes available again.',
      },
    ],
  },
  {
    title: 'My Account',
    icon: UserRound,
    questions: [
      {
        question: 'How can I update my profile?',
        answer:
          'Log in and visit the Account Details section to update your available profile information.',
      },
      {
        question: 'I forgot my password. What should I do?',
        answer:
          'Use the Forgot Password option on the login page and follow the instructions to reset your password.',
      },
      {
        question: 'How can I manage my saved addresses?',
        answer:
          'Visit My Account → Addresses to add, edit, or manage your saved delivery addresses.',
      },
    ],
  },
];

export default function FAQPage() {
  const [activeCategory, setActiveCategory] = useState('All');
  const [openQuestion, setOpenQuestion] = useState(null);

  const categories = ['All', ...faqSections.map((section) => section.title)];

  const visibleSections =
    activeCategory === 'All'
      ? faqSections
      : faqSections.filter((section) => section.title === activeCategory);

  return (
    <main className="min-h-screen bg-[#faf9f6]">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-[#eee9df] bg-[#f3efe7]">
        <div className="absolute -left-24 -top-20 h-72 w-72 rounded-full bg-[#dfc9a7]/30 blur-3xl" />
        <div className="absolute -bottom-24 -right-16 h-80 w-80 rounded-full bg-[#d6b98d]/20 blur-3xl" />

        <div className="container-x relative py-20 text-center sm:py-24">
          <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#dfd2bd] bg-white/80 text-[#a9824f] shadow-sm">
            <HelpCircle size={27} strokeWidth={1.5} />
          </div>

          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.25em] text-[#a9824f]">
            We're here to help
          </p>

          <h1 className="font-serif text-4xl font-medium tracking-tight text-[#292720] sm:text-5xl">
            Frequently Asked Questions
          </h1>

          <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-[#777267] sm:text-base">
            Find answers to common questions about orders, payments,
            delivery, returns, and your account.
          </p>
        </div>
      </section>

      {/* FAQ Content */}
      <section className="container-x py-14 sm:py-20">
        <div className="mx-auto max-w-4xl">
          {/* Category filters */}
          <div className="mb-10 flex flex-wrap justify-center gap-2">
            {categories.map((category) => (
              <button
                key={category}
                onClick={() => {
                  setActiveCategory(category);
                  setOpenQuestion(null);
                }}
                className={`rounded-full border px-5 py-2.5 text-sm font-medium transition ${
                  activeCategory === category
                    ? 'border-[#292720] bg-[#292720] text-white'
                    : 'border-[#e8e3d9] bg-white text-[#68645c] hover:border-[#b99b70] hover:text-[#292720]'
                }`}
              >
                {category}
              </button>
            ))}
          </div>

          {/* FAQ Sections */}
          <div className="space-y-8">
            {visibleSections.map((section) => {
              const Icon = section.icon;

              return (
                <div key={section.title}>
                  <div className="mb-4 flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#eee7dc] text-[#a9824f]">
                      <Icon size={19} strokeWidth={1.7} />
                    </div>

                    <h2 className="font-serif text-2xl font-medium text-[#292720]">
                      {section.title}
                    </h2>
                  </div>

                  <div className="overflow-hidden rounded-2xl border border-[#ebe6dc] bg-white">
                    {section.questions.map((item, index) => {
                      const questionId = `${section.title}-${index}`;
                      const isOpen = openQuestion === questionId;

                      return (
                        <div
                          key={questionId}
                          className={
                            index !== section.questions.length - 1
                              ? 'border-b border-[#eeeae2]'
                              : ''
                          }
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setOpenQuestion(isOpen ? null : questionId)
                            }
                            aria-expanded={isOpen}
                            className="flex w-full items-center justify-between gap-5 px-5 py-5 text-left transition hover:bg-[#fcfbf8] sm:px-7"
                          >
                            <span className="text-sm font-medium leading-6 text-[#343129] sm:text-base">
                              {item.question}
                            </span>

                            <ChevronDown
                              size={19}
                              className={`shrink-0 text-[#a9824f] transition-transform duration-300 ${
                                isOpen ? 'rotate-180' : ''
                              }`}
                            />
                          </button>

                          {isOpen && (
                            <div className="px-5 pb-6 sm:px-7">
                              <p className="max-w-3xl text-sm leading-7 text-[#777267]">
                                {item.answer}
                              </p>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Contact Support */}
      <section className="container-x pb-16 sm:pb-24">
        <div className="mx-auto max-w-4xl overflow-hidden rounded-3xl bg-[#292720] px-6 py-12 text-center sm:px-12">
          <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-[#d6b98d]">
            <MessageCircle size={23} strokeWidth={1.6} />
          </div>

          <h2 className="font-serif text-3xl font-medium text-white">
            Still have questions?
          </h2>

          <p className="mx-auto mt-4 max-w-lg text-sm leading-7 text-white/60">
            Can't find the answer you're looking for? Get in touch with our
            support team and we'll be happy to help.
          </p>

          <Link
            href="/contact"
            className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#d6b98d] px-7 py-3.5 text-sm font-semibold text-[#292720] transition hover:bg-[#e4cda9]"
          >
            Contact Us
            <ArrowRight size={16} />
          </Link>
        </div>
      </section>
    </main>
  );
}
