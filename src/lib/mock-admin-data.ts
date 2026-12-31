// Mock registration data for admin panel
export interface Registration {
  id: string;
  name: string;
  roll: string;
  phone: string;
  department: string;
  hall: string;
  tshirtSize: string;
  paymentMethod: "bkash" | "nagad";
  txId: string;
  senderNumber: string;
  status: "pending" | "verified" | "rejected";
  createdAt: string;
  attended: boolean;
}

export const MOCK_REGISTRATIONS: Registration[] = [
  { id: "1", name: "Rakib Hasan", roll: "1234", phone: "01711111111", department: "Computer Science and Engineering", hall: "Al Beruni Hall", tshirtSize: "L", paymentMethod: "bkash", txId: "9A3F2K1L0P", senderNumber: "01711111111", status: "verified", createdAt: "2025-03-10", attended: false },
  { id: "2", name: "Nusrat Jahan", roll: "5678", phone: "01822222222", department: "Pharmacy", hall: "Pritilata Hall", tshirtSize: "M", paymentMethod: "nagad", txId: "BK12345678", senderNumber: "01822222222", status: "pending", createdAt: "2025-03-11", attended: false },
  { id: "3", name: "Tanvir Ahmed", roll: "2345", phone: "01933333333", department: "Economics", hall: "Mir Mosharraf Hossain Hall", tshirtSize: "XL", paymentMethod: "bkash", txId: "TX98765432", senderNumber: "01933333333", status: "pending", createdAt: "2025-03-12", attended: false },
  { id: "4", name: "Fatema Akter", roll: "3456", phone: "01644444444", department: "English", hall: "Jahanara Imam Hall", tshirtSize: "S", paymentMethod: "nagad", txId: "NG55667788", senderNumber: "01644444444", status: "verified", createdAt: "2025-03-12", attended: true },
  { id: "5", name: "Mostafizur Rahman", roll: "4567", phone: "01555555555", department: "Mathematics", hall: "Shaheed Salam-Barkat Hall", tshirtSize: "L", paymentMethod: "bkash", txId: "BK99887766", senderNumber: "01555555555", status: "rejected", createdAt: "2025-03-13", attended: false },
  { id: "6", name: "Sumaiya Rahman", roll: "6789", phone: "01766666666", department: "Bangla", hall: "Fazilatunnesa Hall", tshirtSize: "M", paymentMethod: "bkash", txId: "BK11223344", senderNumber: "01766666666", status: "pending", createdAt: "2025-03-14", attended: false },
  { id: "7", name: "Ariful Islam", roll: "7890", phone: "01877777777", department: "Physics", hall: "JULY-24 JAGORONI HALL", tshirtSize: "XXL", paymentMethod: "nagad", txId: "NG44556677", senderNumber: "01877777777", status: "verified", createdAt: "2025-03-14", attended: false },
  { id: "8", name: "Tasnim Ferdous", roll: "8901", phone: "01988888888", department: "Chemistry", hall: "Nawab Faizunnesa Hall", tshirtSize: "M", paymentMethod: "bkash", txId: "BK55443322", senderNumber: "01988888888", status: "pending", createdAt: "2025-03-15", attended: false },
];
