// User accounts for the platform
const users = [
  // Admin
  {
    id: 'usr-admin-001',
    email: 'admin@hospitalitysim.com',
    password: 'admin2024',
    name: 'Platform Admin',
    firstName: 'Admin',
    role: 'admin',
  },
  // Instructor
  {
    id: 'usr-instructor-001',
    email: 'frank.demarco@wvu.edu',
    password: 'instructor2024',
    name: 'Frank DeMarco',
    firstName: 'Frank',
    role: 'instructor',
    institution: 'West Virginia University',
    cohortName: 'HM 440 — Hospitality Leadership',
  },
  // Hiring manager
  {
    id: 'usr-hiring-001',
    email: 'hiring@marriott.com',
    password: 'hiring2024',
    name: 'Rebecca Torres',
    firstName: 'Rebecca',
    role: 'hiring_manager',
    company: 'Marriott International',
  },
  // 10 Students
  { id: 'usr-stu-001', email: 'elena.marchetti@wvu.edu', password: 'student', name: 'Elena Marchetti', firstName: 'Elena', role: 'student', institution: 'West Virginia University', enrolledAt: '2025-08-20' },
  { id: 'usr-stu-002', email: 'david.okonkwo@wvu.edu', password: 'student', name: 'David Okonkwo', firstName: 'David', role: 'student', institution: 'West Virginia University', enrolledAt: '2025-08-20' },
  { id: 'usr-stu-003', email: 'sofia.ramirez@wvu.edu', password: 'student', name: 'Sofia Ramirez', firstName: 'Sofia', role: 'student', institution: 'West Virginia University', enrolledAt: '2025-08-20' },
  { id: 'usr-stu-004', email: 'james.whitfield@wvu.edu', password: 'student', name: 'James Whitfield', firstName: 'James', role: 'student', institution: 'West Virginia University', enrolledAt: '2025-08-22' },
  { id: 'usr-stu-005', email: 'priya.anand@wvu.edu', password: 'student', name: 'Priya Anand', firstName: 'Priya', role: 'student', institution: 'West Virginia University', enrolledAt: '2025-08-22' },
  { id: 'usr-stu-006', email: 'marcus.chen@wvu.edu', password: 'student', name: 'Marcus Chen', firstName: 'Marcus', role: 'student', institution: 'West Virginia University', enrolledAt: '2025-08-20' },
  { id: 'usr-stu-007', email: 'hannah.torres@wvu.edu', password: 'student', name: 'Hannah Torres', firstName: 'Hannah', role: 'student', institution: 'West Virginia University', enrolledAt: '2025-08-22' },
  { id: 'usr-stu-008', email: 'liam.beaumont@wvu.edu', password: 'student', name: 'Liam Beaumont', firstName: 'Liam', role: 'student', institution: 'West Virginia University', enrolledAt: '2025-08-25' },
  { id: 'usr-stu-009', email: 'aisha.patel@wvu.edu', password: 'student', name: 'Aisha Patel', firstName: 'Aisha', role: 'student', institution: 'West Virginia University', enrolledAt: '2025-08-20' },
  { id: 'usr-stu-010', email: 'carlos.vega@wvu.edu', password: 'student', name: 'Carlos Vega', firstName: 'Carlos', role: 'student', institution: 'West Virginia University', enrolledAt: '2025-08-25' },
];

export default users;

export function getUserById(id) {
  return users.find((u) => u.id === id) || null;
}

export function getStudents() {
  return users.filter((u) => u.role === 'student');
}

export function getInstructor() {
  return users.find((u) => u.role === 'instructor');
}
