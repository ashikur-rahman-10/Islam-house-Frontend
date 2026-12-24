// English -> Bangla for: POS, Expenses, Suppliers & vendor payments, Permission editor, Invoice edit.
// (merged with the other dictionaries; the English text must match exactly)
const BN_NEW = {
    // ---- shared small words ----
    "% Percent": "% শতাংশ", "৳ Taka": "৳ টাকা", "Close (Esc)": "বন্ধ করুন (Esc)", "Cancel (Esc)": "বাতিল (Esc)",
    "Line total": "লাইন মোট", "Loading…": "লোড হচ্ছে…", "Total billed": "মোট বিল", "Date & time": "তারিখ ও সময়", "Bill date": "বিলের তারিখ", "Bill no.": "বিল নং",
    "Save changes": "পরিবর্তন সংরক্ষণ করুন", "Print (P)": "প্রিন্ট (P)", "Paid by": "পরিশোধের মাধ্যম", "book": "বই", "Books": "বইগুলো", "Book": "বই",

    // ---- POS ----
    "3. Customer": "৩. কাস্টমার", "4. Bill & payment": "৪. বিল ও পেমেন্ট", "Amount received": "প্রাপ্ত টাকা",
    "Amount box: Enter saves the sale. Empty = nothing received, whole bill stays due (registered customer only). F8 = fill the full amount.": "অ্যামাউন্ট বক্সে এন্টার দিলে বিক্রি সেভ হবে। খালি = কিছু পাওয়া যায়নি, পুরো বিল বাকি থাকবে (শুধু নিবন্ধিত কাস্টমার)। F8 = পুরো টাকা বসান।",
    "Check the payment": "পেমেন্ট দেখে নিন", "Complete sale (Ctrl+Enter)": "বিক্রি সম্পন্ন করুন (Ctrl+Enter)",
    "F2 search · F3 customer · F4 payment · ↑↓ choose · Enter add / next · Tab next box · Ctrl+Enter save sale": "F2 সার্চ · F3 কাস্টমার · F4 পেমেন্ট · ↑↓ বাছাই · Enter যোগ / পরের ঘর · Tab পরের ঘর · Ctrl+Enter বিক্রি সেভ",
    "Fill the full amount (F8)": "পুরো টাকা বসান (F8)", "Full": "পুরোটা", "New sale (N)": "নতুন বিক্রি (N)", "Next: customer (F3) →": "পরের ধাপ: কাস্টমার (F3) →",
    "Price (change)": "দাম (পরিবর্তন)", "Print automatically after save": "সেভ করার পর নিজে থেকে প্রিন্ট করুন", "Remove (Ctrl+Delete)": "মুছুন (Ctrl+Delete)",
    "Search: title (Bangla / English / Banglish), author, SKU, ISBN, barcode": "সার্চ: নাম (বাংলা / ইংরেজি / বাংলিশ), লেখক, SKU, ISBN, বারকোড",
    "Some items have no wholesale price": "কিছু পণ্যের পাইকারি দাম নেই", "Type 2-3 letters, ↑ ↓ to choose, Enter to add": "২-৩ অক্ষর লিখুন, ↑ ↓ দিয়ে বাছুন, Enter দিলে যোগ হবে",
    "Choose a registered customer to leave an amount due.": "বাকি রাখতে একজন নিবন্ধিত কাস্টমার বেছে নিন।", "Payments are more than the total.": "পেমেন্ট মোটের চেয়ে বেশি।",
    "Invoice created": "ইনভয়েস তৈরি হয়েছে", "Sale completed": "বিক্রি সম্পন্ন হয়েছে", "This sale was already recorded": "এই বিক্রি আগেই সেভ হয়েছে", "out of stock": "স্টক নেই",
    "Walk-in": "ওয়াক-ইন", "Walk-in customer": "ওয়াক-ইন কাস্টমার", "Sale from": "বিক্রির মাধ্যম", "Shop counter": "দোকানের কাউন্টার", "Phone call": "ফোন কল", "Other": "অন্যান্য",
    "Price list": "দামের তালিকা", "Retail": "খুচরা", "Wholesale / reseller": "পাইকারি / রিসেলার", "Bill discount": "বিল ডিসকাউন্ট", "Type": "ধরন", "Discount type": "ডিসকাউন্টের ধরন",
    "Method": "মাধ্যম", "+ Split payment": "+ ভাগ করে পেমেন্ট", "Over-paid": "বেশি পরিশোধ", "Transaction reference (required)": "লেনদেন রেফারেন্স (আবশ্যক)",
    "Non-cash payments entered by sales staff are verified by a manager.": "সেলস স্টাফের দেওয়া নগদ-ছাড়া পেমেন্ট ম্যানেজার যাচাই করবেন।",
    "Processing sale…": "বিক্রি প্রক্রিয়া হচ্ছে…", "Processing…": "প্রক্রিয়া হচ্ছে…", "Complete sale": "বিক্রি সম্পন্ন করুন",
    "Search above (or scan a barcode) to add the first": "প্রথমটি যোগ করতে ওপরে সার্চ করুন (বা বারকোড স্ক্যান করুন):",
    "Paper size": "কাগজের সাইজ", "Quantity": "পরিমাণ", "Discount": "ডিসকাউন্ট",

    // ---- Customer picker ----
    "01XXXXXXXXX": "০১XXXXXXXXX", "Address * (Enter saves)": "ঠিকানা * (Enter দিলে সেভ হবে)", "Address is required": "ঠিকানা আবশ্যক", "Enter the address": "ঠিকানা লিখুন",
    "Search customer by mobile number (or name)": "মোবাইল নম্বর (বা নাম) দিয়ে কাস্টমার খুঁজুন",
    "Walk-in customer: no name, phone or address needed and no customer record is created. Walk-in sales must be paid in full.": "ওয়াক-ইন কাস্টমার: নাম, ফোন বা ঠিকানা লাগবে না, কোনো কাস্টমার রেকর্ড তৈরি হবে না। ওয়াক-ইন বিক্রির পুরো টাকা নিতে হবে।",
    "↑ ↓ choose · Enter select · Esc = walk-in customer": "↑ ↓ বাছাই · Enter নির্বাচন · Esc = ওয়াক-ইন কাস্টমার",
    "customers match. Pick the right one — nothing is selected automatically.": "কাস্টমার মিলেছে। সঠিকটি বেছে নিন, নিজে থেকে কিছু নির্বাচন হবে না।",

    // ---- Invoice edit ----
    "Edit invoice": "ইনভয়েস এডিট", "A walk-in invoice must be paid in full": "ওয়াক-ইন ইনভয়েসের পুরো টাকা নিতে হবে",
    "Add another item (type 2-3 letters, ↑ ↓ and Enter)": "আরেকটি পণ্য যোগ করুন (২-৩ অক্ষর লিখুন, ↑ ↓ ও Enter)", "Already paid:": "ইতিমধ্যে পরিশোধ:", "Invoice updated": "ইনভয়েস হালনাগাদ হয়েছে",
    "Keep at least one item": "কমপক্ষে একটি পণ্য রাখুন", "New due:": "নতুন বাকি:", "New total:": "নতুন মোট:", "Old total:": "আগের মোট:",
    "Reason for the change (saved in the audit log)": "পরিবর্তনের কারণ (অডিট লগে সংরক্ষিত হবে)", "Search by name or SKU": "নাম বা SKU দিয়ে খুঁজুন",
    "Stock and totals are redone automatically. Prices of items already on the invoice do not change. Payments already received stay as they are.": "স্টক ও মোট নিজে থেকে নতুন করে হিসাব হবে। ইনভয়েসে থাকা পণ্যের দাম বদলাবে না। আগে পাওয়া পেমেন্ট যেমন আছে তেমনই থাকবে।",
    "Write the reason for this change": "এই পরিবর্তনের কারণ লিখুন", "e.g. customer returned one copy at the counter": "যেমন: কাস্টমার কাউন্টারে একটি কপি ফেরত দিয়েছেন",
    "You can edit until": "এডিট করতে পারবেন", "Edited": "এডিট হয়েছে", "· price": "· দাম", "· stock": "· স্টক",
    "Invoices made from online orders cannot be edited": "অনলাইন অর্ডার থেকে হওয়া ইনভয়েস এডিট করা যায় না", "This invoice has a return, so it cannot be edited": "এই ইনভয়েসে রিটার্ন আছে, তাই এডিট করা যাবে না",
    "Only a finished invoice can be edited": "শুধু সম্পন্ন ইনভয়েস এডিট করা যায়", "This old invoice has no stock record, so it cannot be edited": "এই পুরনো ইনভয়েসে স্টকের রেকর্ড নেই, তাই এডিট করা যাবে না",
    "You do not have permission to edit invoices": "ইনভয়েস এডিটের অনুমতি আপনার নেই", "You can only edit your own invoices": "আপনি শুধু নিজের ইনভয়েস এডিট করতে পারবেন",
    "Each item may appear only once; increase the quantity instead": "প্রতিটি পণ্য একবারই থাকতে পারবে; বরং পরিমাণ বাড়ান",
    "Changing a price at the POS is turned off in Settings": "POS-এ দাম পরিবর্তন সেটিংসে বন্ধ করা আছে",

    // ---- Permission editor ----
    "A card only shows when the person has the permission behind it (for example profit cards need \"See profit and cost figures\"). Choose the cards to hide some of them.": "কার্ডের পেছনের অনুমতি থাকলেই কার্ড দেখাবে (যেমন লাভের কার্ডের জন্য \"লাভ ও খরচের হিসাব দেখা\" লাগে)। কিছু কার্ড লুকাতে \"কার্ড বেছে নিন\" দিন।",
    "All the time": "সব সময়", "Automatic (everything their permissions allow)": "স্বয়ংক্রিয় (অনুমতি অনুযায়ী সব)", "Choose the cards": "কার্ড বেছে নিন", "Custom (no preset)": "কাস্টম (প্রিসেট ছাড়া)",
    "Daily cards": "দৈনিক কার্ড", "Overall cards": "সামগ্রিক কার্ড", "New preset name": "নতুন প্রিসেটের নাম", "Save as preset": "প্রিসেট হিসেবে সংরক্ষণ", "Start from a preset": "প্রিসেট থেকে শুরু করুন",
    "Only on the day the invoice was made": "শুধু যেদিন ইনভয়েস করা হয়েছে সেদিন", "Only within 1 day (24 hours) after the invoice is made": "ইনভয়েস করার ১ দিনের (২৪ ঘণ্টা) মধ্যে",
    "Only within 30 minutes after the invoice is made": "ইনভয়েস করার ৩০ মিনিটের মধ্যে", "Only within 6 hours after the invoice is made": "ইনভয়েস করার ৬ ঘণ্টার মধ্যে",
    "needs a permission they do not have": "যে অনুমতি তার নেই সেটি দরকার", "e.g. dhaka-showroom": "যেমন: dhaka-showroom",
    ". Greyed boxes are permissions you are not allowed to grant.": "। ধূসর ঘরগুলো আপনি দিতে পারবেন না।", "Permissions for": "অনুমতি:",

    // ---- Expenses ----
    "Add category": "ক্যাটাগরি যোগ করুন", "All categories": "সব ক্যাটাগরি", "All types": "সব ধরন", "Amount (৳)": "পরিমাণ (৳)", "Category added": "ক্যাটাগরি যোগ হয়েছে",
    "Category name (Enter adds it, Esc cancels)": "ক্যাটাগরির নাম (Enter দিলে যোগ হবে, Esc দিলে বাতিল)", "Expense date": "খরচের তারিখ", "Filter by category": "ক্যাটাগরি অনুযায়ী ফিল্টার",
    "New expense category": "নতুন খরচের ক্যাটাগরি", "Note (who took it, why)": "নোট (কে নিলেন, কেন)", "Owner withdrawal": "মালিকের উত্তোলন", "Owner withdrawal (malik nilo)": "মালিকের উত্তোলন (মালিক নিলেন)",
    "Business expense": "ব্যবসার খরচ", "Business expenses": "ব্যবসার খরচ", "Owner withdrawals": "মালিকের উত্তোলন", "owner withdrawal": "মালিকের উত্তোলন",
    "Owner withdrawals reduce the account balance but are NOT counted as a business expense, so they do not reduce operating profit. Reports show them separately.": "মালিকের উত্তোলনে অ্যাকাউন্টের ব্যালেন্স কমে, কিন্তু এটি ব্যবসার খরচ হিসেবে গণ্য হয় না, তাই পরিচালন লাভ কমে না। রিপোর্টে আলাদা দেখানো হয়।",
    "Recorded at": "রেকর্ডের সময়", "Recorded by": "রেকর্ড করেছেন", "Reference (bank / bKash transaction no.)": "রেফারেন্স (ব্যাংক / বিকাশ লেনদেন নম্বর)",
    "Search expenses": "খরচ খুঁজুন", "Search no. / note": "নম্বর / নোট খুঁজুন", "Type the new category name (at least 2 letters)": "নতুন ক্যাটাগরির নাম লিখুন (কমপক্ষে ২ অক্ষর)",
    "Type the new category name and press Enter first": "আগে নতুন ক্যাটাগরির নাম লিখে Enter চাপুন", "Void reason": "বাতিলের কারণ", "Voided at": "বাতিলের সময়", "Voided by": "বাতিল করেছেন",
    "＋ Add new category…": "＋ নতুন ক্যাটাগরি যোগ করুন…", "New": "নতুন", "New owner withdrawal": "নতুন মালিকের উত্তোলন", "New expense": "নতুন খরচ", "Expense recorded": "খরচ রেকর্ড হয়েছে", "Owner withdrawal recorded": "মালিকের উত্তোলন রেকর্ড হয়েছে",
    "Enter or Tab = next box · ↑ ↓ choose in a list · Enter on the last box saves · Ctrl+Enter saves from anywhere": "Enter বা Tab = পরের ঘর · ↑ ↓ তালিকা থেকে বাছাই · শেষ ঘরে Enter দিলে সেভ · Ctrl+Enter যেকোনো জায়গা থেকে সেভ",
    "Add expense": "খরচ যোগ করুন", "Record withdrawal": "উত্তোলন রেকর্ড করুন", "Record owner withdrawal?": "মালিকের উত্তোলন রেকর্ড করবেন?", "Yes, record it": "হ্যাঁ, রেকর্ড করুন",
    "Description": "বিবরণ", "Taken from": "যেখান থেকে নেওয়া", "Paid from": "যেখান থেকে পরিশোধ", "Date": "তারিখ", "Category": "ক্যাটাগরি", "Recorded": "রেকর্ড", "Voided": "বাতিল হয়েছে", "Owner withdrawals are turned off in Settings": "মালিকের উত্তোলন সেটিংসে বন্ধ করা আছে",
    "Choose one of the listed categories": "তালিকার একটি ক্যাটাগরি বেছে নিন", "This category already exists": "এই ক্যাটাগরি আগেই আছে", "Category name must be 2-30 characters": "ক্যাটাগরির নাম ২-৩০ অক্ষরের হতে হবে",
    "Rent": "ভাড়া", "Salary": "বেতন", "Utilities": "ইউটিলিটি", "Transport": "পরিবহন", "Printing": "ছাপা", "Marketing": "মার্কেটিং", "Packaging": "প্যাকেজিং", "Maintenance": "রক্ষণাবেক্ষণ",
    "Business expenses (posted)": "ব্যবসার খরচ (পোস্ট করা)", "Owner withdrawals (posted)": "মালিকের উত্তোলন (পোস্ট করা)",

    // ---- Settings ----
    "Allow changing a price on a POS sale (when off, the POS shows only the set price)": "POS বিক্রিতে দাম পরিবর্তনের অনুমতি (বন্ধ থাকলে POS-এ শুধু নির্ধারিত দাম দেখাবে)",
    "Allow the \"Owner withdrawal\" type in Expenses (when off, it disappears from the Expenses form and the server refuses it)": "খরচে \"মালিকের উত্তোলন\" ধরনের অনুমতি (বন্ধ থাকলে এটি খরচের ফর্ম থেকে সরে যাবে ও সার্ভার গ্রহণ করবে না)",
    "Allow negative stock (not recommended)": "ঋণাত্মক স্টকের অনুমতি (প্রস্তাবিত নয়)", "Payment methods": "পেমেন্টের মাধ্যম", "(Super Admin only)": "(শুধু সুপার অ্যাডমিন)",

    // ---- Menu ----
    "Add Payments": "পেমেন্ট যোগ করুন", "Customer payments": "কাস্টমার পেমেন্ট", "Payment & Suppliers": "পেমেন্ট ও সাপ্লায়ার", "Payment History": "পেমেন্টের ইতিহাস", "Purchases (stock in)": "ক্রয় (স্টক ইন)", "Suppliers": "সাপ্লায়ার",

    // ---- Suppliers ----
    "+ New supplier": "+ নতুন সাপ্লায়ার", "Last payment": "সর্বশেষ পেমেন্ট", "Search supplier name / phone": "সাপ্লায়ারের নাম / ফোন খুঁজুন", "Search suppliers": "সাপ্লায়ার খুঁজুন",
    "Suppliers with due": "বাকি আছে এমন সাপ্লায়ার", "Total we owe": "আমরা মোট যা দেনা", "Paid": "পরিশোধ", "Edit": "এডিট", "Pay": "পরিশোধ",
    "Edit supplier": "সাপ্লায়ার এডিট", "New supplier": "নতুন সাপ্লায়ার", "Add supplier": "সাপ্লায়ার যোগ করুন", "Supplier added": "সাপ্লায়ার যোগ হয়েছে", "Supplier updated": "সাপ্লায়ার হালনাগাদ হয়েছে",
    "Enter = next box · Enter on the last box saves": "Enter = পরের ঘর · শেষ ঘরে Enter দিলে সেভ", "Enter the supplier name": "সাপ্লায়ারের নাম লিখুন", "Supplier name *": "সাপ্লায়ারের নাম *", "Phone": "ফোন", "Address": "ঠিকানা",
    "Opening balance we owe them (৳) — what was due before using this system": "শুরুর দেনা (৳) — এই সফটওয়্যার ব্যবহারের আগে যা বাকি ছিল",
    "A supplier with this name already exists": "এই নামে সাপ্লায়ার আগেই আছে", "Supplier not found": "সাপ্লায়ার পাওয়া যায়নি",
    "← All suppliers": "← সব সাপ্লায়ার", "Edit name & details": "নাম ও তথ্য এডিট", "+ Add payment": "+ পেমেন্ট যোগ করুন", "Settle full due": "পুরো বাকি পরিশোধ",
    "Advance paid": "অগ্রিম দেওয়া", "Bills (purchases)": "বিল (ক্রয়)", "Due after": "পরের বাকি", "No payment yet": "এখনও কোনো পেমেন্ট নেই", "No phone or address saved": "ফোন বা ঠিকানা সংরক্ষিত নেই",
    "No purchase bills": "কোনো ক্রয়ের বিল নেই", "No. of bills": "বিলের সংখ্যা", "No. of payments": "পেমেন্টের সংখ্যা", "Payment history": "পেমেন্টের ইতিহাস", "Purchase no.": "ক্রয় নং", "Total paid": "মোট পরিশোধ",
    "You do not have permission to see payments.": "পেমেন্ট দেখার অনুমতি আপনার নেই।", "of book-production work billed by this vendor.": "এই ভেন্ডরের বই-প্রকাশনা কাজের বিল।", "Total billed includes": "মোট বিলের মধ্যে আছে",
    "Total discount": "মোট ডিসকাউন্ট", "Due": "বাকি", 
    // ---- Add vendor payment ----
    "Add vendor payment": "ভেন্ডর পেমেন্ট যোগ করুন", "Amount paid (৳) — F8 = full due": "পরিশোধ (৳) — F8 = পুরো বাকি", "Choose a vendor": "একজন ভেন্ডর বেছে নিন",
    "Choose a vendor to see what is due and every earlier payment, with its date and time.": "কত বাকি ও আগের সব পেমেন্ট (তারিখ ও সময়সহ) দেখতে একজন ভেন্ডর বেছে নিন।",
    "Disc.": "ছাড়", "Discount (৳) — the part the vendor waives": "ডিসকাউন্ট (৳) — ভেন্ডর যে অংশ ছেড়ে দেন",
    "Enter = next box · ↑ ↓ choose in a list · Enter on the last box saves": "Enter = পরের ঘর · ↑ ↓ তালিকা থেকে বাছাই · শেষ ঘরে Enter দিলে সেভ",
    "Enter the amount paid or a discount": "পরিশোধের পরিমাণ বা ডিসকাউন্ট লিখুন", "Enter the transaction reference": "লেনদেনের রেফারেন্স লিখুন",
    "Find a payment (payment no., vendor name or bill no.) — ↑ ↓ and Enter to open": "পেমেন্ট খুঁজুন (পেমেন্ট নং, ভেন্ডরের নাম বা বিল নং) — ↑ ↓ ও Enter দিয়ে খুলুন",
    "No payment found": "কোনো পেমেন্ট পাওয়া যায়নি", "Note / description": "নোট / বিবরণ", "Payment date": "পেমেন্টের তারিখ", "Payment details": "পেমেন্টের বিবরণ", "Payment saved": "পেমেন্ট সংরক্ষিত হয়েছে",
    "Save payment (Ctrl+Enter)": "পেমেন্ট সংরক্ষণ (Ctrl+Enter)", "This payment clears": "এই পেমেন্টে মেটে", "Transaction reference *": "লেনদেন রেফারেন্স *", "Vendor (supplier) *": "ভেন্ডর (সাপ্লায়ার) *",
    "Vendor bill / memo number": "ভেন্ডরের বিল / মেমো নম্বর", "Vendor payments": "ভেন্ডর পেমেন্ট", "You do not have permission to see payment history.": "পেমেন্টের ইতিহাস দেখার অনুমতি আপনার নেই।",
    "e.g. VPAY-26-012 or vendor name": "যেমন: SPAY-26-012 বা ভেন্ডরের নাম", "Bill": "বিল", "Due now": "এখন বাকি", "Set automatically when saved": "সেভ করার সময় নিজে থেকে বসবে", "Vendor (supplier)": "ভেন্ডর (সাপ্লায়ার)",
    "Type the vendor name…": "ভেন্ডরের নাম লিখুন…", "No vendor found": "কোনো ভেন্ডর পাওয়া যায়নি", "A transaction reference is required for non-cash payments": "নগদ-ছাড়া পেমেন্টে লেনদেনের রেফারেন্স লাগবে",
    "Amount paid": "পরিশোধিত টাকা", "advance": "অগ্রিম", "no due": "বাকি নেই",


    // ---- Bill-wise vendor payments ----
    "＋ New bill": "＋ নতুন বিল", "Pay which bill? (↑ ↓ to choose)": "কোন বিলের পেমেন্ট? (↑ ↓ দিয়ে বাছুন)", "Pay which bill": "কোন বিলের পেমেন্ট",
    "Vendor bill / memo number *": "ভেন্ডরের বিল / মেমো নম্বর *", "Bill amount (৳) *": "বিলের পরিমাণ (৳) *", "Bill": "বিল", "Bill amount": "বিলের পরিমাণ", "Paid / waived so far": "এ পর্যন্ত পরিশোধ / ছাড়",
    "Amount paid now (৳) — F8 = whole due": "এখন পরিশোধ (৳) — F8 = পুরো বাকি", "Due on this bill now": "এই বিলে এখন বাকি", "Still due on this bill (pay later)": "এই বিলে এখনও বাকি (পরে দেবেন)",
    "Vendor total due after this": "এরপর ভেন্ডরের মোট বাকি", "Save bill only (Ctrl+Enter)": "শুধু বিল সংরক্ষণ (Ctrl+Enter)", "Bill saved": "বিল সংরক্ষিত হয়েছে",
    "Enter the vendor's bill number": "ভেন্ডরের বিল নম্বর লিখুন", "Enter the bill amount": "বিলের পরিমাণ লিখুন", "Opening balance": "শুরুর বাকি", "Other due (purchases / production)": "অন্যান্য বাকি (ক্রয় / প্রকাশনা কাজ)",
    "Vendor bills (what is still due on each)": "ভেন্ডরের বিল (প্রতিটিতে কত বাকি)", "No bills yet": "এখনও কোনো বিল নেই", "+ Add bill": "+ বিল যোগ করুন", "Purchase orders": "ক্রয়ের অর্ডার",
    "Bill total": "বিলের মোট", "Still due on this bill": "এই বিলে এখনও বাকি", "Vendor due before this payment": "এই পেমেন্টের আগে ভেন্ডরের বাকি", "Vendor due after this payment": "এই পেমেন্টের পরে ভেন্ডরের বাকি",
    "Bill not found for this supplier": "এই সাপ্লায়ারের এই বিল পাওয়া যায়নি", "Choose one thing to pay: a bill, the opening balance, a new bill or a general payment": "একটি জিনিসের পেমেন্ট বেছে নিন: বিল, শুরুর বাকি, নতুন বিল বা সাধারণ পেমেন্ট",
    "unpaid": "অপরিশোধিত", "partial": "আংশিক", "paid": "পরিশোধিত",


    // ---- Data backup / restore / clear ----
    "Data backup": "ডেটা ব্যাকআপ", "1. Back up (download a .json file)": "১. ব্যাকআপ (.json ফাইল ডাউনলোড)", "Download backup": "ব্যাকআপ ডাউনলোড", "Backup file saved": "ব্যাকআপ ফাইল সংরক্ষিত হয়েছে",
    "Saves every record: books, sales, customers, suppliers, payments, expenses, accounts, settings and staff accounts. Keep the file private, because it also holds staff password hashes. It is safe to do this at any time.": "সব রেকর্ড সেভ হয়: বই, বিক্রি, কাস্টমার, সাপ্লায়ার, পেমেন্ট, খরচ, অ্যাকাউন্ট, সেটিংস ও স্টাফ অ্যাকাউন্ট। ফাইলটি গোপন রাখুন, কারণ এতে স্টাফের পাসওয়ার্ড হ্যাশও থাকে। এটি যেকোনো সময় করা নিরাপদ।",
    "2. Restore from a backup file": "২. ব্যাকআপ ফাইল থেকে পুনরুদ্ধার", "Replaces ALL current data with the file's data. Everyone is signed out afterwards. Sign in with an account that exists in the backup.": "বর্তমান সব ডেটা ফাইলের ডেটা দিয়ে বদলে যাবে। এরপর সবাই সাইন-আউট হবে। ব্যাকআপে আছে এমন অ্যাকাউন্ট দিয়ে সাইন-ইন করুন।",
    "Type RESTORE to confirm": "নিশ্চিত করতে RESTORE লিখুন", "Your password": "আপনার পাসওয়ার্ড", "Restore now": "এখনই পুনরুদ্ধার করুন", "Restoring…": "পুনরুদ্ধার হচ্ছে…", "Saving…": "সংরক্ষণ হচ্ছে…",
    "Data restored. Please sign in again.": "ডেটা পুনরুদ্ধার হয়েছে। অনুগ্রহ করে আবার সাইন-ইন করুন।", "This is not a backup file made by this system": "এটি এই সিস্টেমের তৈরি ব্যাকআপ ফাইল নয়", "Could not read this file": "ফাইলটি পড়া যায়নি",
    "3. Clear all data": "৩. সব ডেটা মুছে ফেলুন", "Deletes every sale, invoice, product, customer, supplier, payment, expense, stock record and number counter, so you can start fresh. Kept: staff accounts, settings, permission presets and the audit log. Payment accounts stay but start from zero. This cannot be undone.": "সব বিক্রি, ইনভয়েস, পণ্য, কাস্টমার, সাপ্লায়ার, পেমেন্ট, খরচ, স্টকের রেকর্ড ও নম্বর কাউন্টার মুছে যাবে, যাতে নতুন করে শুরু করা যায়। থাকবে: স্টাফ অ্যাকাউন্ট, সেটিংস, পারমিশন প্রিসেট ও অডিট লগ। পেমেন্ট অ্যাকাউন্ট থাকবে কিন্তু শূন্য থেকে শুরু হবে। এটি ফেরানো যাবে না।",
    "I have downloaded a backup and I want to delete everything": "আমি ব্যাকআপ ডাউনলোড করেছি এবং সবকিছু মুছতে চাই", "Type DELETE ALL DATA to confirm": "নিশ্চিত করতে DELETE ALL DATA লিখুন", "Delete all data": "সব ডেটা মুছুন", "Deleting…": "মুছে ফেলা হচ্ছে…", "All data cleared": "সব ডেটা মুছে ফেলা হয়েছে",
    "Your password is not correct": "আপনার পাসওয়ার্ড সঠিক নয়", "Back up, restore and clear all data (Super Admin only)": "সব ডেটার ব্যাকআপ, পুনরুদ্ধার ও মুছে ফেলা (শুধু সুপার অ্যাডমিন)",
    "← Payment History": "← পেমেন্টের ইতিহাস", "Vendor page": "ভেন্ডরের পাতা", "+ Add another payment (N)": "+ আরেকটি পেমেন্ট যোগ করুন (N)", "Vendor payment": "ভেন্ডর পেমেন্ট", "View": "দেখুন",

    "You sign in with Google, so Google will ask you to confirm once more when you press the button.": "আপনি গুগল দিয়ে সাইন-ইন করেন, তাই বোতাম চাপলে গুগল আরেকবার নিশ্চিত করতে বলবে।",
    "Please confirm with Google again (a fresh Google sign-in is needed)": "অনুগ্রহ করে আবার গুগল দিয়ে নিশ্চিত করুন (নতুন করে গুগল সাইন-ইন দরকার)", "Please sign in again": "অনুগ্রহ করে আবার সাইন-ইন করুন",

    "Payment records": "পেমেন্টের রেকর্ড", "Account": "অ্যাকাউন্ট", "Paid date": "পরিশোধের তারিখ", "Printed on:": "প্রিন্টের সময়:", "What to back up": "কী কী ব্যাকআপ হবে", "All data": "সব ডেটা",
    "Download backup (all data)": "ব্যাকআপ ডাউনলোড (সব ডেটা)", "Download backup (selected)": "ব্যাকআপ ডাউনলোড (বাছাই করা)", "This file will replace:": "এই ফাইল যা বদলে দেবে:",
    "Users (staff and customer logins)": "ইউজার (স্টাফ ও কাস্টমারের লগইন)", "Customers": "কাস্টমার", "Books / products and catalog": "বই / পণ্য ও ক্যাটালগ", "Stock and inventory": "স্টক ও ইনভেন্টরি",
    "Invoices, sales, returns and quotations": "ইনভয়েস, বিক্রি, রিটার্ন ও কোটেশন", "Suppliers, vendor bills, payments and purchases": "সাপ্লায়ার, ভেন্ডর বিল, পেমেন্ট ও ক্রয়", "Expenses, payment accounts and transactions": "খরচ, পেমেন্ট অ্যাকাউন্ট ও লেনদেন",
    "Settings and permission presets": "সেটিংস ও পারমিশন প্রিসেট", "Records imported from the old software": "পুরনো সফটওয়্যার থেকে আনা রেকর্ড", "Number counters (invoice, payment, expense numbers)": "নম্বর কাউন্টার (ইনভয়েস, পেমেন্ট, খরচের নম্বর)", "Audit log": "অডিট লগ",
    "The file has no data to restore": "ফাইলে পুনরুদ্ধার করার মতো ডেটা নেই",

    "Sales & Customers": "বিক্রি ও কাস্টমার", "Books & Stock": "বই ও স্টক", "Online orders": "অনলাইন অর্ডার",
    "Print statement": "স্টেটমেন্ট প্রিন্ট", "Vendor statement": "ভেন্ডর স্টেটমেন্ট", "VENDOR STATEMENT": "ভেন্ডর স্টেটমেন্ট", "Particulars": "বিবরণ", "Balance due": "বাকি", "Balance brought forward": "আগের জের",
    "No entries in this period": "এই সময়ে কোনো এন্ট্রি নেই", "Vendor signature": "ভেন্ডরের স্বাক্ষর", "Period": "সময়কাল", "← Vendor page": "← ভেন্ডরের পাতা", "Total": "মোট",

    "View orders": "অর্ডারগুলো দেখুন",

    "Confirm order": "অর্ডার নিশ্চিত করুন", "Start processing": "প্রসেসিং শুরু করুন", "Mark shipped": "পাঠানো হয়েছে", "Mark delivered": "পৌঁছেছে", "Cancel order": "অর্ডার বাতিল", "← All orders": "← সব অর্ডার",
    "No orders for this period": "এই সময়ে কোনো অর্ডার নেই", "NEW": "নতুন", "New": "নতুন", "Confirmed": "নিশ্চিত", "Processing": "প্রসেসিং", "Shipped": "পাঠানো হয়েছে", "Delivered": "পৌঁছেছে", "Cancelled": "বাতিল", "Details": "বিস্তারিত", "Invoice": "ইনভয়েস",

    "Admin login →": "অ্যাডমিন লগইন →", "Admin login": "অ্যাডমিন লগইন",

    // ---- Vendor payment history ----
    "Print list": "তালিকা প্রিন্ট", "Search vendor / payment no. / bill no.": "ভেন্ডর / পেমেন্ট নং / বিল নং খুঁজুন", "Search vendor payments": "ভেন্ডর পেমেন্ট খুঁজুন", "Vendor payment history": "ভেন্ডর পেমেন্টের ইতিহাস",
    "Payment no.": "পেমেন্ট নং", "Vendor": "ভেন্ডর", "Payments": "পেমেন্ট", "By": "কার দ্বারা",

    // ---- Voucher ----
    "Authorised by": "অনুমোদনকারী", "Bill amount settled": "মেটানো বিলের পরিমাণ", "Discount (negotiated)": "ডিসকাউন্ট (আলোচনায়)", "Due after this payment": "এই পেমেন্টের পরে বাকি", "Due before this payment": "এই পেমেন্টের আগে বাকি",
    "Paid on": "পরিশোধের সময়", "Received by (vendor)": "গ্রহণকারী (ভেন্ডর)", "VENDOR PAYMENT VOUCHER": "ভেন্ডর পেমেন্ট ভাউচার", "Vendor bill / memo no.": "ভেন্ডরের বিল / মেমো নং", "Prepared by:": "প্রস্তুতকারী:", "no money paid": "টাকা দেওয়া হয়নি",
    "Payment not found": "পেমেন্ট পাওয়া যায়নি", "Reference": "রেফারেন্স", "Note": "নোট",

    // ---- Invoice print (labels added/used) ----
    "Amount in words:": "কথায়:", "Printed on:": "প্রিন্টের সময়:",

    // ---- Purchases ----
    "Add the stock now (the goods have arrived). It goes in as a new batch with its own cost, so you do not need to add it again in Inventory.": "এখনই স্টক যোগ করুন (মাল এসে গেছে)। এটি নিজস্ব খরচসহ নতুন ব্যাচ হিসেবে ঢুকবে, তাই ইনভেন্টরিতে আবার যোগ করতে হবে না।",

    // ---- Permission catalog (sent by the server) ----
    "Products & catalog": "পণ্য ও ক্যাটালগ", "View products": "পণ্য দেখা", "Create / edit products and catalog entries": "পণ্য ও ক্যাটালগ তৈরি / এডিট", "Archive and restore products": "পণ্য আর্কাইভ ও পুনরুদ্ধার",
    "Manage storefront banners": "স্টোরফ্রন্টের ব্যানার পরিচালনা", "Inventory & purchases": "ইনভেন্টরি ও ক্রয়", "View stock": "স্টক দেখা", "Adjust stock / record damage": "স্টক সমন্বয় / ক্ষতি রেকর্ড",
    "Manage purchases and suppliers": "ক্রয় ও সাপ্লায়ার পরিচালনা", "Sales, POS & orders": "বিক্রি, POS ও অর্ডার", "Use POS": "POS ব্যবহার", "View own sales": "নিজের বিক্রি দেখা", "View all sales": "সব বিক্রি দেখা",
    "Manage online orders": "অনলাইন অর্ডার পরিচালনা", "Give discounts (within the limit)": "ডিসকাউন্ট দেওয়া (সীমার মধ্যে)", "Approve discounts above the limit": "সীমার বেশি ডিসকাউন্ট অনুমোদন", "Sell at wholesale prices": "পাইকারি দামে বিক্রি",
    "Change a price on a POS sale (also needs Settings → \"Allow changing a price\")": "POS বিক্রিতে দাম পরিবর্তন (সেটিংসে \"দাম পরিবর্তনের অনুমতি\"-ও চালু থাকতে হবে)",
    "Edit invoices (time limit is chosen per person)": "ইনভয়েস এডিট (সময়সীমা প্রত্যেকের জন্য আলাদা ঠিক হয়)", "Create and edit own quotations": "নিজের কোটেশন তৈরি ও এডিট", "See everyone's quotations": "সবার কোটেশন দেখা",
    "Approve quotations": "কোটেশন অনুমোদন", "Convert accepted quotations to invoices": "গৃহীত কোটেশন ইনভয়েসে রূপান্তর", "Reserve / release stock for a quotation": "কোটেশনের জন্য স্টক রিজার্ভ / মুক্ত",
    "Suppliers & vendor payments": "সাপ্লায়ার ও ভেন্ডর পেমেন্ট", "View suppliers and their payment history": "সাপ্লায়ার ও তাদের পেমেন্টের ইতিহাস দেখা", "Add new suppliers": "নতুন সাপ্লায়ার যোগ", "Edit supplier name and details": "সাপ্লায়ারের নাম ও তথ্য এডিট",
    "Add vendor payments (with discount)": "ভেন্ডর পেমেন্ট যোগ (ডিসকাউন্টসহ)", "View and print vendor payment history": "ভেন্ডর পেমেন্টের ইতিহাস দেখা ও প্রিন্ট", "Edit customer profiles": "কাস্টমারের প্রোফাইল এডিট",
    "Payments & expenses": "পেমেন্ট ও খরচ", "Collect any payment": "যেকোনো পেমেন্ট গ্রহণ", "Collect payments on own sales": "নিজের বিক্রির পেমেন্ট গ্রহণ", "View payments and accounts": "পেমেন্ট ও অ্যাকাউন্ট দেখা",
    "View expenses": "খরচ দেখা", "Record and void expenses": "খরচ রেকর্ড ও বাতিল", "Add new expense categories": "নতুন খরচের ক্যাটাগরি যোগ", "Own sales report": "নিজের বিক্রির রিপোর্ট", "Team sales reports": "টিমের বিক্রির রিপোর্ট",
    "All-employee sales reports": "সব কর্মীর বিক্রির রিপোর্ট", "See cash and bank balances": "ক্যাশ ও ব্যাংক ব্যালেন্স দেখা", "Financial reports": "আর্থিক রিপোর্ট", "Inventory reports": "ইনভেন্টরি রিপোর্ট", "See profit and cost figures": "লাভ ও খরচের হিসাব দেখা",
    "Administration": "প্রশাসন", "Manage employees and their permissions": "কর্মী ও তাদের অনুমতি পরিচালনা", "View settings": "সেটিংস দেখা", "Change settings": "সেটিংস পরিবর্তন", "Full audit log": "সম্পূর্ণ অডিট লগ", "Limited audit log": "সীমিত অডিট লগ",
    "Super Admin": "সুপার অ্যাডমিন", "Admin": "অ্যাডমিন", "Manager": "ম্যানেজার", "Sales Executive": "সেলস এক্সিকিউটিভ",

    // ---- Feature switches (sent by the server) ----
    "Report exports (Excel)": "রিপোর্ট এক্সপোর্ট (এক্সেল)", "Excel download buttons on reports.": "রিপোর্টে এক্সেল ডাউনলোডের বোতাম।", "Advanced reports": "উন্নত রিপোর্ট",
    "Profit trend, best/slow-moving items, sales by creator/publisher/category/employee, due aging, account reconciliation.": "লাভের ধারা, বেশি/কম বিক্রির পণ্য, প্রস্তুতকারী/প্রকাশক/ক্যাটাগরি/কর্মী অনুযায়ী বিক্রি, বাকির বয়স, অ্যাকাউন্ট মিলানো।",
    "The purchase order page: create purchases from a supplier, receive stock into batches, cancel. Off for now: Suppliers and vendor payments keep working without it.": "ক্রয়ের পাতা: সাপ্লায়ার থেকে ক্রয় তৈরি, ব্যাচে স্টক গ্রহণ, বাতিল। আপাতত বন্ধ: এটি ছাড়াও সাপ্লায়ার ও ভেন্ডর পেমেন্ট চলবে।",
    "Create, approve, print and convert price quotations. No stock is touched until a quotation becomes an invoice.": "দামের কোটেশন তৈরি, অনুমোদন, প্রিন্ট ও ইনভয়েসে রূপান্তর। কোটেশন ইনভয়েস না হওয়া পর্যন্ত স্টকে হাত পড়ে না।",
    "Quotation stock reservation": "কোটেশনের স্টক রিজার্ভ", "Lets an authorized person hold stock for an approved quotation until its valid-until date. Turning it off releases every active reservation.": "অনুমোদিত কোটেশনের জন্য মেয়াদ পর্যন্ত স্টক ধরে রাখা যাবে। বন্ধ করলে সব চালু রিজার্ভ ছাড়া পাবে।",
    "Wholesale / reseller prices": "পাইকারি / রিসেলার দাম", "A wholesale price list for POS and quotations (needs a wholesale price on each item).": "POS ও কোটেশনের জন্য পাইকারি দামের তালিকা (প্রতিটি পণ্যে পাইকারি দাম লাগবে)।",
    "Manage the home page slider with images, text banners, schedule and mobile images.": "ছবি, লেখার ব্যানার, সময়সূচি ও মোবাইল ছবিসহ হোম পেজের স্লাইডার পরিচালনা।",
    "Quotations": "কোটেশন", "Storefront banners": "স্টোরফ্রন্ট ব্যানার",


    // ---- dashboard board and Excel bulk entry ----
    "Customize": "সাজান", "Reset to default": "আগের মতো করুন", "Add widgets": "উইজেট যোগ করুন", "Everything is already on your dashboard.": "সব উইজেট ড্যাশবোর্ডে আছে।",
    "Your dashboard is empty. Press Customize to add widgets.": "আপনার ড্যাশবোর্ড খালি। উইজেট যোগ করতে \"সাজান\" চাপুন।", "Remove": "সরান", "Charts and lists": "চার্ট ও তালিকা", "Open": "খুলুন", "Dashboard saved": "ড্যাশবোর্ড সেভ হয়েছে",
    "Sales by day": "দিনভিত্তিক বিক্রি", "Sales and expenses, last 6 months": "বিক্রি ও খরচ, গত ৬ মাস", "Best sellers": "সবচেয়ে বেশি বিক্রি", "Where sales came from": "কোন মাধ্যমে বিক্রি", "This month's expenses by category": "এই মাসের খরচ (ক্যাটাগরি অনুযায়ী)",
    "Highest customer dues": "সবচেয়ে বেশি বাকি কাস্টমার", "Running out of stock": "স্টক ফুরিয়ে আসছে", "Latest invoices": "সর্বশেষ ইনভয়েস", "Online orders to confirm": "নিশ্চিত করার অনলাইন অর্ডার", "Nothing to show yet.": "দেখানোর মতো কিছু নেই।", "No sales in these days.": "এই দিনগুলোতে কোনো বিক্রি নেই।",
    "Last 7 days": "গত ৭ দিন", "Last 30 days": "গত ৩০ দিন", "Last 90 days": "গত ৯০ দিন", "Net sales": "নিট বিক্রি",
    "Excel bulk entry": "এক্সেল থেকে একসাথে যোগ", "Add many from Excel": "এক্সেল থেকে একসাথে যোগ করুন", "Download the Excel format": "এক্সেল ফরম্যাট ডাউনলোড", "Check file": "ফাইল যাচাই করুন", "Checking…": "যাচাই হচ্ছে…", "Choose a file": "একটি ফাইল বাছুন",
    "Show them on the website": "ওয়েবসাইটে দেখান", "File checked": "ফাইল যাচাই হয়েছে", "Ready": "প্রস্তুত", "Skipped": "বাদ যাবে", "Problem": "সমস্যা", "New names that will be added": "যে নতুন নামগুলো যোগ হবে", "Names added": "যোগ হওয়া নাম",
    // ---- delete part of the data ----
    "Delete data": "ডাটা ডিলিট", "Delete part of the data": "ডাটার কিছু অংশ ডিলিট করুন", "I have downloaded a backup": "আমি ব্যাকআপ ডাউনলোড করেছি", "Type DELETE to confirm": "নিশ্চিত করতে DELETE লিখুন", "Delete selected": "বাছাই করাগুলো ডিলিট করুন",
    // ---- MRP and discounts ----
    "MRP (মুদ্রিত মূল্য)": "মুদ্রিত মূল্য (MRP)", "MRP": "মুদ্রিত মূল্য", "Price after discount": "ছাড়ের পরে দাম", "Stock value (at MRP)": "স্টকের মূল্য (মুদ্রিত মূল্যে)",
    "Discount on many": "একসাথে ছাড়", "Discount type": "ছাড়ের ধরন", "Occasion name (optional)": "উপলক্ষের নাম (ঐচ্ছিক)", "Last day (optional)": "শেষ দিন (ঐচ্ছিক)", "Remove discount": "ছাড় সরান", "Search to mark": "বাছাই করতে খুঁজুন", "Clear marks": "বাছাই মুছুন",
    // ---- Dashboard cards not yet listed ----
    };

export default BN_NEW;
