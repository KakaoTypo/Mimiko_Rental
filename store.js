/* Mimiko Camera Rental System - Shared Data Store & Utilities */
(function () {
  const STORAGE_KEY = "mimiko_rental_system_v1";

  const DEFAULT_DATA = {
    customers: [
      {
        id: "CUST-1001",
        fullName: "Maya Lin",
        email: "maya.lin@example.com",
        phone: "+60 12-345 6789",
        password: "demo1234",
        idNumber: "990412-10-5432"
      },
      {
        id: "CUST-1002",
        fullName: "Daniel Hakim",
        email: "daniel.hakim@example.com",
        phone: "+60 17-889 2210",
        password: "demo1234",
        idNumber: "971103-14-6129"
      }
    ],
    session: {
      currentCustomerId: "CUST-1001"
    },
    cameras: [
      {
        id: "CAM-01",
        name: "Sony A7 IV Full-Frame Kit",
        brand: "Sony",
        category: "Mirrorless",
        dailyRate: 145,
        deposit: 400,
        totalStock: 3,
        availableStock: 2,
        specs: "33MP Exmor R CMOS, 4K 60p 10-bit 4:2:2, Real-time Eye AF, 5-axis IBIS",
        included: ["Sony A7 IV Body", "FE 28-70mm f/3.5-5.6 OSS", "2x NP-FZ100 Batteries", "Dual Charger", "Peak Design Strap", "Hard Case"],
        reviews: [
          { id: "REV-1", customerName: "Daniel Hakim", rating: 5, comment: "Crisp autofocus and immaculate sensor condition. Battery lasted a full wedding shoot.", date: "2026-11-18" }
        ]
      },
      {
        id: "CAM-02",
        name: "Canon EOS R6 Mark II",
        brand: "Canon",
        category: "Mirrorless",
        dailyRate: 155,
        deposit: 450,
        totalStock: 2,
        availableStock: 2,
        specs: "24.2MP Full-Frame, 40fps Electronic Shutter, 6K Oversampled 4K 60p, Dual Pixel CMOS AF II",
        included: ["EOS R6 Mark II Body", "RF 24-105mm f/4L IS USM", "2x LP-E6NH Batteries", "LC-E6 Charger", "Weather-Sealed Bag"],
        reviews: [
          { id: "REV-2", customerName: "Maya Lin", rating: 5, comment: "Super reliable low-light performance and the RF 24-105L lens included is sharp.", date: "2026-10-29" }
        ]
      },
      {
        id: "CAM-03",
        name: "RED Komodo 6K Cinema Rig",
        brand: "RED",
        category: "Cinema/Action",
        dailyRate: 420,
        deposit: 1200,
        totalStock: 2,
        availableStock: 1,
        specs: "Super 35 Global Shutter CMOS, 6K 40fps / 4K 60fps REDCODE RAW, RF Mount, 16+ Stops DR",
        included: ["Komodo 6K Brain", "Tilta Cage & Top Handle", "2x V-Mount 98Wh Batteries", "512GB CFast 2.0 Card + Reader", "5-inch SDI Monitor"],
        reviews: []
      },
      {
        id: "CAM-04",
        name: "Nikon D850 Pro DSLR",
        brand: "Nikon",
        category: "DSLR",
        dailyRate: 120,
        deposit: 350,
        totalStock: 2,
        availableStock: 2,
        specs: "45.7MP BSI Full-Frame CMOS, 153-Point AF System, 4K UHD Video, Magnesium Alloy Body",
        included: ["Nikon D850 Body", "AF-S 24-70mm f/2.8E ED VR", "2x EN-EL15c Batteries", "MH-25a Charger", "Padded Backpack"],
        reviews: [
          { id: "REV-3", customerName: "Maya Lin", rating: 4, comment: "Workhorse DSLR for studio portraits. Heavy setup, so definitely add a tripod.", date: "2026-09-14" }
        ]
      },
      {
        id: "CAM-05",
        name: "DJI Osmo Pocket 3 Creator Combo",
        brand: "DJI",
        category: "Cinema/Action",
        dailyRate: 65,
        deposit: 180,
        totalStock: 4,
        availableStock: 4,
        specs: "1-inch CMOS Sensor, 4K/120fps, 3-Axis Mechanical Gimbal, 2-inch Rotatable OLED, DJI Mic 2",
        included: ["Osmo Pocket 3", "DJI Mic 2 Transmitter", "Battery Handle", "Wide-Angle Lens", "Mini Tripod", "Carrying Bag"],
        reviews: []
      },
      {
        id: "CAM-06",
        name: "Canon EOS 5D Mark IV",
        brand: "Canon",
        category: "DSLR",
        dailyRate: 110,
        deposit: 300,
        totalStock: 1,
        availableStock: 0,
        specs: "30.4MP Full-Frame CMOS, 61-Point High-Density Reticular AF, Dual Pixel RAW, Built-in GPS/Wi-Fi",
        included: ["5D Mark IV Body", "EF 50mm f/1.2L USM", "2x LP-E6N Batteries", "Charger", "Shoulder Bag"],
        reviews: []
      }
    ],
    accessories: [
      { id: "ACC-01", name: "Sony FE 70-200mm f/2.8 GM OSS II", category: "Lenses", dailyRate: 75, stock: 3, active: true },
      { id: "ACC-02", name: "DJI RS 4 Pro 3-Axis Gimbal", category: "Gimbals", dailyRate: 55, stock: 4, active: true },
      { id: "ACC-03", name: "Manfrotto Befree GT Carbon Tripod", category: "Tripods", dailyRate: 25, stock: 6, active: true },
      { id: "ACC-04", name: "Sony TOUGH 128GB V90 SDXC Card (2-Pack)", category: "SD Cards", dailyRate: 18, stock: 10, active: true },
      { id: "ACC-05", name: "Aputure Amaran 200x S Bi-Color LED Kit", category: "Lighting", dailyRate: 60, stock: 3, active: true },
      { id: "ACC-06", name: "Rode Wireless PRO Dual-Channel Mic", category: "Audio", dailyRate: 35, stock: 5, active: true }
    ],
    rentals: [
      {
        id: "RNT-2026-881",
        customerId: "CUST-1001",
        cameraId: "CAM-01",
        accessoryIds: ["ACC-03", "ACC-04"],
        startDate: "2026-12-10",
        endDate: "2026-12-13",
        days: 3,
        fulfillment: "Store Pickup",
        deliveryAddress: "",
        deliveryNotes: "Picking up at 10:30 AM counter",
        deliveryStatus: "Store Pickup",
        rentalSubtotal: 564,
        deliveryFee: 0,
        deposit: 400,
        totalAmount: 964,
        paymentStatus: "Verified",
        paymentVerifiedAt: "2026-12-08 14:22",
        status: "Ready for Pickup",
        refundStatus: "None",
        refundAmount: 0,
        returnNotes: "",
        createdAt: "2026-12-08"
      },
      {
        id: "RNT-2026-882",
        customerId: "CUST-1002",
        cameraId: "CAM-03",
        accessoryIds: ["ACC-02", "ACC-05"],
        startDate: "2026-12-09",
        endDate: "2026-12-12",
        days: 3,
        fulfillment: "Delivery",
        deliveryAddress: "Suite 12-04, Menara Axis, Petaling Jaya, Selangor",
        deliveryNotes: "Call studio producer upon lobby arrival",
        deliveryStatus: "Out for Delivery",
        rentalSubtotal: 1605,
        deliveryFee: 25,
        deposit: 1200,
        totalAmount: 2830,
        paymentStatus: "Verified",
        paymentVerifiedAt: "2026-12-08 18:05",
        status: "Picked Up / Active",
        refundStatus: "None",
        refundAmount: 0,
        returnNotes: "",
        createdAt: "2026-12-08"
      },
      {
        id: "RNT-2026-875",
        customerId: "CUST-1001",
        cameraId: "CAM-02",
        accessoryIds: ["ACC-06"],
        startDate: "2026-11-20",
        endDate: "2026-11-22",
        days: 2,
        fulfillment: "Store Pickup",
        deliveryAddress: "",
        deliveryNotes: "",
        deliveryStatus: "Store Pickup",
        rentalSubtotal: 380,
        deliveryFee: 0,
        deposit: 450,
        totalAmount: 830,
        paymentStatus: "Verified",
        paymentVerifiedAt: "2026-11-19 09:40",
        status: "Returned / Completed",
        refundStatus: "Deposit Refunded",
        refundAmount: 450,
        returnNotes: "Returned on time, zero scratches, sensor clean.",
        createdAt: "2026-11-18"
      },
      {
        id: "RNT-2026-889",
        customerId: "CUST-1001",
        cameraId: "CAM-05",
        accessoryIds: ["ACC-04"],
        startDate: "2026-12-18",
        endDate: "2026-12-20",
        days: 2,
        fulfillment: "Delivery",
        deliveryAddress: "No. 18, Jalan Kristal 7/68, Seksyen 7, Shah Alam",
        deliveryNotes: "Leave with guardhouse if unavailable",
        deliveryStatus: "Scheduled",
        rentalSubtotal: 166,
        deliveryFee: 25,
        deposit: 180,
        totalAmount: 371,
        paymentStatus: "Unpaid / Pending",
        paymentVerifiedAt: "",
        status: "Pending Payment Verification",
        refundStatus: "None",
        refundAmount: 0,
        returnNotes: "",
        createdAt: "2026-12-09"
      }
    ]
  };

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function getState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const initial = clone(DEFAULT_DATA);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
        return initial;
      }
      return JSON.parse(raw);
    } catch (e) {
      return clone(DEFAULT_DATA);
    }
  }

  function saveState(state) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function resetDemoData() {
    const fresh = clone(DEFAULT_DATA);
    saveState(fresh);
    return fresh;
  }

  function getCurrentCustomer(state) {
    const s = state || getState();
    if (!s.session || !s.session.currentCustomerId) return null;
    return s.customers.find((c) => c.id === s.session.currentCustomerId) || null;
  }

  function formatMoney(amount) {
    return "RM " + Number(amount || 0).toFixed(2);
  }

  function calcDays(startStr, endStr) {
    if (!startStr || !endStr) return 1;
    const start = new Date(startStr + "T00:00:00");
    const end = new Date(endStr + "T00:00:00");
    const diff = Math.round((end - start) / (1000 * 60 * 60 * 24));
    return diff > 0 ? diff : 1;
  }

  function showToast(message, type = "info") {
    let container = document.getElementById("toast-container");
    if (!container) {
      container = document.createElement("div");
      container.id = "toast-container";
      container.className = "toast-container";
      document.body.appendChild(container);
    }
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.remove();
    }, 3400);
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  window.MimikoStore = {
    getState,
    saveState,
    resetDemoData,
    getCurrentCustomer,
    formatMoney,
    calcDays,
    showToast,
    escapeHtml
  };
})();
