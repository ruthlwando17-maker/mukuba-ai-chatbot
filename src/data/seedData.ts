/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { FAQ, UniversityDocument, User, AnalyticsData } from '../types';

export const initialUsers: User[] = [
  {
    id: 'user-admin',
    email: 'admin@mukuba.edu.zm',
    role: 'admin',
    name: 'Dr. Mwansa Chanda',
  },
  {
    id: 'user-student',
    email: '20251104@mukuba.edu.zm',
    role: 'student',
    name: 'Mwila Chisenga',
    studentId: 'MU/2025/1104',
  },
];

export const initialFAQs: FAQ[] = [
  {
    id: 'faq-1',
    category: 'Admissions',
    question: 'What are the general admission requirements for undergraduate degree programmes?',
    answer: 'General admission requirements at Mukuba University require a minimum of five (5) O-Level Credits or better, which must include English Language, Mathematics, and Science/Chemistry/Physics. Specific school or programme requirements may apply (e.g., higher marks in Mathematics or Sciences for Engineering or Natural Science programs). Applications can be submitted online via the Mukuba Portal or by submitting manual forms to the Registrar\'s office.',
    keywords: ['entry', 'requirement', 'o level', 'admission', 'apply', 'credits', 'gce'],
    views: 342,
    isPinned: true,
    lastUpdatedBy: 'Dr. Mwansa Chanda',
    lastUpdatedAt: '2026-05-10T14:30:00Z',
  },
  {
    id: 'faq-2',
    category: 'Registration',
    question: 'How do I perform course registration on the student portal?',
    answer: 'To register for courses: 1. Log in to your Mukuba Student Portal account. 2. Navigate to the "Academic" or "Course Registration" tab. 3. Select your courses according to your curriculum sheet for the semester. 4. Verify your selections and click "Submit Selection". Note: Course registration is only activated after paying the minimum required percentage of tuition fees (normally 50%) and clearing all outstanding arrears.',
    keywords: ['course', 'registration', 'portal', 'register', 'status', 'enrollment'],
    views: 415,
    isPinned: true,
    lastUpdatedBy: 'Dr. Mwansa Chanda',
    lastUpdatedAt: '2026-05-15T09:12:00Z',
  },
  {
    id: 'faq-3',
    category: 'Tuition Fees',
    question: 'What is the tuition fee structure, and how can I pay?',
    answer: 'Tuition fees vary by school. For School of Education, it is approximately ZMW 4,500 - ZMW 5,500 per semester. For Natural Sciences, Engineering, and Tech courses, fees range from ZMW 6,000 - ZMW 7,500 per semester. Payment must be made directly through the bank using bank deposit slips or electronic bill system (Zanaco Billmuster, Indo-Zambia Bank, or Atlas Mara), or via authorized Mobile Money (Airtel, MTN, ZAMTEL) payment networks. Always quote your correct Student ID number as the reference.',
    keywords: ['fees', 'tuition', 'payment', 'money', 'deposit', 'bank', 'zanaco', 'billmuster', 'cost'],
    views: 589,
    isPinned: true,
    lastUpdatedBy: 'Dr. Mwansa Chanda',
    lastUpdatedAt: '2026-05-12T11:00:00Z',
  },
  {
    id: 'faq-4',
    category: 'Accommodation',
    question: 'How do I apply for on-campus student housing/accommodation?',
    answer: 'On-campus housing allocation is done online through the Student Portal prior to the beginning of the semester. Students must click on "Accommodation Booking", choose an available hostel block (such as Copperbelt, Muchinga, or Luapula Hall), and submit the request. Allocation is on a "first-come, first-served" basis. Standard on-campus housing costs ZMW 1,200 per semester. Students who secure a room must pay and print their lodging pass before moving in.',
    keywords: ['hostel', 'room', 'housing', 'accommodation', 'dormitory', 'paying', 'booking', 'halls'],
    views: 290,
    isPinned: false,
    lastUpdatedBy: 'Dr. Mwansa Chanda',
    lastUpdatedAt: '2026-05-08T16:45:00Z',
  },
  {
    id: 'faq-5',
    category: 'Exams & Results',
    question: 'How and when can I access my continuous assessment (CA) and final exam results?',
    answer: 'Continuous Assessment (CA) marks are usually published on the portal 2 weeks before final examinations. Final results are published online in the portal under the "Academic Record" or "My Results" option. Senate approves the results first, after which they are uploaded. If you have "Missing Results" or need CA verification, immediately notify your Course Lecturer or visit the departmental office with your marked scripts.',
    keywords: ['results', 'exam', 'grades', 'ca', 'marks', 'missing', 'senate', 'assessment'],
    views: 480,
    isPinned: false,
    lastUpdatedBy: 'Dr. Mwansa Chanda',
    lastUpdatedAt: '2026-05-20T10:05:00Z',
  },
  {
    id: 'faq-6',
    category: 'ICT Help Desk',
    question: 'How do I activate my institutional email and connect to the university Wi-Fi?',
    answer: 'Your institutional student email format is "studentID@mukuba.edu.zm" (e.g. MU20251104@mukuba.edu.zm). To activate, visit the ICT Helpdesk at the library or log in with the default password (supplied during admissions orientation) at mail.google.com. To connect to the campus Wi-Fi (Mukuba-WiFi), select the network on your device, use Enterprise authentication, enter your student ID as identity, and your portal password as password.',
    keywords: ['wifi', 'email', 'internet', 'portal password', 'ict', 'helpdesk', 'labs', 'connection'],
    views: 512,
    lastUpdatedBy: 'Dr. Mwansa Chanda',
    lastUpdatedAt: '2026-05-18T08:30:00Z',
  },
  {
    id: 'faq-7',
    category: 'Graduation',
    question: 'What is the academic clearance process for graduation?',
    answer: 'Students aiming to graduate must undergo complete clearance across five departments: Academic Registry, Library, Student Affairs (Accommodation & Sports), ICT (Arrears & Assets Check), and Finance Office (Zero balance requirement). The clearance form must be downloaded, physically or digitally signed by head officers of each section, and submitted back to the Admissions and Exams Office, alongside a graduation fee of ZMW 800.',
    keywords: ['clearance', 'graduate', 'gown', 'registry', 'alumni', 'certificate', 'fees'],
    views: 180,
    lastUpdatedBy: 'Dr. Mwansa Chanda',
    lastUpdatedAt: '2026-05-22T12:00:00Z',
  },
  {
    id: 'faq-8',
    category: 'Scholarships',
    question: 'Does the school support GRZ student loans or public sponsorships?',
    answer: 'Yes. Mukuba University students are eligible for the Higher Education Loans and Scholarships Board (HELSB) schemes, TEVETA bursaries, and other private sponsorships. Applications for HELSB loans are advertised through national media and must be submitted directly to HELSB according to their schedule. Once an award is confirmed, HELSB submits the list directly to the Finance Director to update student portal credits.',
    keywords: ['scholarship', 'bursary', 'loan', 'helsb', 'grz', 'sponsorship', 'funding'],
    views: 310,
    lastUpdatedBy: 'Dr. Mwansa Chanda',
    lastUpdatedAt: '2026-05-14T09:40:00Z',
  },
];

export const initialDocuments: UniversityDocument[] = [
  {
    id: 'doc-1',
    title: 'Mukuba University General Admissions & Academic Regulations Policy',
    content: `MUKUBA UNIVERSITY ACADEMIC CHARTER & GENERAL REGULATIONS
1. STRUCTURE OF ACADEMIC YEAR
The academic year of Mukuba University is structured on a sessional/semester basis composed of two primary semesters of 16 weeks each: 14 weeks for lecturing/instruction, 1 week for study/recess, and 1 week for examinations. Exceptional trimesters may run for specific postgraduate or professional programs.

2. ENROLLMENT GUIDELINES
A student becomes fully admitted only upon receipt of an official letter of admission from the Academic Registrar, full payment of first-semester mandatory administrative fees (medical, sports, ICT, library, registration fees), and completing physical verification of original papers (Grade 12 certificate, NRC or Passport, birth certificate).
Dual registration (being registered in two academic degree programs concurrently within Mukuba) is strictly forbidden.

3. COURSE DROP AND ADD POLICY
Students are allowed to drop or add elective courses within the first two (2) weeks of the semester. Such adjustments must be approved by the Head of Department (HOD) and the Dean of the school, and registered in the Student Portal ERP. Dropping a course after the fourth week of lecture triggers academic penalties (withdrawn transcript status).

4. EXAM ELIGIBILITY (THE 80% RULE)
No student shall be eligible to sit for any final university course examinations unless they have:
a. Registered officially for the course on the portal.
b. Attended at least 80% of all lectures, tutorials, and practical laboratory sessions.
c. Fully completed and obtained Continuous Assessment (CA) marks.
Ineligible students will be marked "DNE" (Did Not Enter) on their transcripts.`,
    fileType: 'TXT',
    uploadDate: '2026-05-10T14:30:00Z',
    uploadedBy: 'Dr. Mwansa Chanda',
    size: '1.4 KB',
  },
  {
    id: 'doc-2',
    title: 'Mukuba University Financial Policy & Zanaco Billmuster System Handbook',
    content: `MUKUBA UNIVERSITY CODE OF FINANCE & PAYMENTS
1. TUITION FEE PAYMENTS
All tuition fees, hostel accommodation fares, graduation charges, and penalty fees are quoted in Zambian Kwacha (ZMW). Payment must be made directly to official bank accounts. Academic Registry and Finance staff are strictly forbidden from accepting direct cash or check payments.

2. THE "ZANACO BILLMUSTER" INTEGRATION
The university uses the Zanaco Billmuster electronic remittance platform. To make a payment:
- Visit any Zanaco bank branch, Indo-Zambia bank, or Atlas Mara teller, and request a "Zanaco Billmuster" deposit to the "Mukuba University" vendor.
- You must provide your active Student Identification Number.
- The Zanaco system verifies the Student ID against the real-time database. If correct, the transaction will process, and a transaction certificate is generated.
- The student portal system updates account credits immediately (within 10-15 minutes). No manual physical receipts submission is required unless accounts trigger errors.

3. SEMESTER INSTALLMENT PLAN
Under exceptional circumstances, students may apply to register under an approved instalment payment scheme:
- First Installment: 50% of the tuition fee plus 100% of all administrative charges must be cleared in full before course registration and hostel allocation.
- Second Installment: 25% of the tuition fee must be cleared by Week 6.
- Final Installment: The remaining 25% must be cleared by Week 12.
Failure to clear the final installment blocks results access and blocks taking final examinations.`,
    fileType: 'TXT',
    uploadDate: '2026-05-12T11:00:00Z',
    uploadedBy: 'Dr. Mwansa Chanda',
    size: '1.5 KB',
  },
  {
    id: 'doc-3',
    title: 'Mukuba University Student Code of Conduct & On-Campus Housing Guidelines',
    content: `MUKUBA UNIVERSITY RESIDENTIAL & CONDUCT MANUAL
1. HOSTEL BOOKING & REGULATIONS
Housing allocation is purely on a first-pay and first-booked order. No allocation is done on credit.
- Room Sharing: Standard rooms are shared among four (4) students. Squatting (harboring unregistered occupants in a hostel room) is a severe disciplinary offense. Discovered squatters and their hosts are subject to immediate eviction and a heavy fine of ZMW 1,500.
- Electrical Equipment: High-wattage heating elements (electric braziers, stoves, laundry irons, and boilers) are strictly prohibited in the sleeping quarters. Only laptops, small table fans, and chargers are permitted. Cooking in the hostel rooms is banned; students must use designated communal kitchens.

2. SUBSTANCE ABUSE AND SECURITY RULES
Mukuba University operates on a strict zero-tolerance drug and alcohol policy. Underage drinking, being in possession of narcotics, or displaying disorderly behavior in the rooms or teaching blocks attracts immediate suspension.
Quiet hours in the residence halls must be observed from 23:00 hours to 06:00 hours daily.

3. DISCIPLINARY RESOLUTIONS
Disciplinary infractions are overseen by the Student Disciplinary Committee chaired by the Dean of Student Affairs. Students have the right to a fair hearing, presentation of evidence, and a legal or student union representative. Appeals can be written within 14 days and submitted to the Vice Chancellor's office.`,
    fileType: 'TXT',
    uploadDate: '2026-05-18T15:20:00Z',
    uploadedBy: 'Dr. Mwansa Chanda',
    size: '1.6 KB',
  },
];

export const initialAnalytics: AnalyticsData = {
  totalConversations: 1254,
  satisfactionRate: 95.8,
  unhandledQueries: 14,
  activeUsersCount: 412,
  categoryStats: [
    { category: 'Admissions', count: 284 },
    { category: 'Tuition Fees', count: 395 },
    { category: 'Registration', count: 210 },
    { category: 'Accommodation', count: 180 },
    { category: 'ICT Help Desk', count: 145 },
    { category: 'Exams & Results', count: 110 },
    { category: 'Graduation', count: 65 },
    { category: 'Scholarships', count: 90 },
  ],
  dailyVolume: [
    { date: '05-21', volume: 45 },
    { date: '05-22', volume: 52 },
    { date: '05-23', volume: 68 },
    { date: '05-24', volume: 74 },
    { date: '05-25', volume: 92 },
    { date: '05-26', volume: 112 },
    { date: '05-27', volume: 120 },
  ],
};
