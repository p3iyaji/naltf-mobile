#!/usr/bin/env python3
"""Generate Apple App Store documentation PDF for NASS Library."""

from pathlib import Path

from fpdf import FPDF

OUTPUT = Path(__file__).resolve().parent.parent / "docs" / "APPLE_APP_STORE_DOCUMENTATION.pdf"


class StoreDocPDF(FPDF):
    def header(self):
        if self.page_no() == 1:
            return
        self.set_font("Helvetica", "I", 8)
        self.set_text_color(100, 100, 100)
        self.cell(0, 8, "NASS Library - Apple App Store Documentation", align="R")
        self.ln(10)

    def footer(self):
        self.set_y(-15)
        self.set_font("Helvetica", "I", 8)
        self.set_text_color(120, 120, 120)
        self.cell(0, 10, f"Page {self.page_no()}", align="C")

    def doc_title(self, title: str, subtitle: str):
        self.set_font("Helvetica", "B", 22)
        self.set_text_color(20, 60, 40)
        self.multi_cell(0, 10, title)
        self.ln(2)
        self.set_font("Helvetica", "", 11)
        self.set_text_color(80, 80, 80)
        self.multi_cell(0, 6, subtitle)
        self.ln(4)
        self.set_draw_color(20, 60, 40)
        self.set_line_width(0.6)
        self.line(10, self.get_y(), 200, self.get_y())
        self.ln(8)

    def section(self, title: str):
        self.ln(4)
        self.set_font("Helvetica", "B", 13)
        self.set_text_color(20, 60, 40)
        self.multi_cell(0, 7, title)
        self.ln(2)

    def subsection(self, title: str):
        self.ln(2)
        self.set_font("Helvetica", "B", 11)
        self.set_text_color(40, 40, 40)
        self.multi_cell(0, 6, title)
        self.ln(1)

    def body(self, text: str):
        self.set_x(self.l_margin)
        self.set_font("Helvetica", "", 10)
        self.set_text_color(30, 30, 30)
        self.multi_cell(0, 5, text)
        self.ln(1)

    def bullet(self, text: str):
        self.set_x(self.l_margin)
        self.set_font("Helvetica", "", 10)
        self.set_text_color(30, 30, 30)
        self.multi_cell(0, 5, f"- {text}")

    def field_block(self, label: str, value: str, note: str | None = None):
        self.set_x(self.l_margin)
        self.set_font("Helvetica", "B", 10)
        self.set_text_color(20, 60, 40)
        self.multi_cell(0, 5, label)
        self.set_x(self.l_margin)
        self.set_font("Helvetica", "", 10)
        self.set_text_color(30, 30, 30)
        self.multi_cell(0, 5, value)
        if note:
            self.set_x(self.l_margin)
            self.set_font("Helvetica", "I", 9)
            self.set_text_color(90, 90, 90)
            self.multi_cell(0, 4, note)
        self.ln(2)

    def table_row(self, col1: str, col2: str, header: bool = False):
        if header:
            self.set_font("Helvetica", "B", 9)
            self.set_fill_color(235, 242, 238)
        else:
            self.set_font("Helvetica", "", 9)
            self.set_fill_color(255, 255, 255)
        self.set_text_color(30, 30, 30)
        if self.get_y() > 260:
            self.add_page()
        self.set_x(self.l_margin)
        self.cell(55, 6, col1, border=1, fill=True)
        self.cell(135, 6, col2, border=1, fill=True)
        self.ln()


def build_pdf() -> None:
    pdf = StoreDocPDF()
    pdf.set_auto_page_break(auto=True, margin=18)
    pdf.add_page()

    pdf.doc_title(
        "NASS Library",
        "Apple App Store Documentation\nNational Assembly Library Trust Fund (NALTF) | Version 1.0.3 (Build 2)\nGenerated: July 12, 2026",
    )

    pdf.section("1. Document Purpose")
    pdf.body(
        "This document provides ready-to-use metadata, compliance guidance, and review notes for "
        "submitting and maintaining the NASS Library iOS app in App Store Connect. Copy the fields "
        "below directly into App Store Connect where indicated."
    )

    pdf.section("2. App Identity and Technical Details")
    rows = [
        ("Field", "Value"),
        ("App Name", "NASS Library"),
        ("Subtitle (App Store)", "National Assembly Library"),
        ("Bundle Identifier", "com.naltf.nasslibrary"),
        ("SKU", "nass-library-ios (recommended)"),
        ("Primary Language", "English (U.S.)"),
        ("Version (CFBundleShortVersionString)", "1.0.3"),
        ("Build Number (CFBundleVersion)", "2"),
        ("Minimum iOS Version", "12.0"),
        ("Supported Devices", "iPhone and iPad"),
        ("Orientation", "Portrait (primary); iPad supports all orientations"),
        ("URL Scheme", "nasslibrary"),
        ("Uses Non-Exempt Encryption", "No (ITSAppUsesNonExemptEncryption = false)"),
        ("API Base URL (production)", "https://naltf.com/mobile/public/api"),
    ]
    for i, (c1, c2) in enumerate(rows):
        pdf.table_row(c1, c2, header=(i == 0))

    pdf.section("3. App Store Connect Listing Metadata")

    pdf.subsection("3.1 Promotional Text (170 characters max)")
    pdf.field_block(
        "Promotional Text",
        "Access Nigeria's National Assembly e-library, track legislation, register for events, "
        "and plan physical library visits - all in one official NALTF app.",
        "Optional. Can be updated without a new app version.",
    )

    pdf.subsection("3.2 Description (4,000 characters max)")
    pdf.field_block(
        "Description",
        "NASS Library is the official mobile app of the National Assembly Library Trust Fund "
        "(NALTF). It brings legislative information, digital library resources, and National "
        "Assembly services to your iPhone and iPad.\n\n"
        "E-LIBRARY\n"
        "Browse categories and digital resources from the National Assembly library collection. "
        "Open and preview documents, save items to your personal reading list when signed in, "
        "and explore frequently asked questions.\n\n"
        "PHYSICAL LIBRARY VISITS\n"
        "Register for in-person visits to the National Assembly Library. Submit your details, "
        "receive a registration reference number, and browse available physical materials "
        "from the library catalogue.\n\n"
        "BILL TRACKER\n"
        "Follow legislative business with access to bills, members of the National Assembly, "
        "and assembly sessions. Search and filter to find the information you need.\n\n"
        "LATEST NEWS AND EVENTS\n"
        "Stay informed with news and announcements. View upcoming NASS events, register "
        "directly in the app, and see featured highlights on the home screen.\n\n"
        "UNIFIED SEARCH\n"
        "Search across the e-library, bill tracker, news, FAQs, and more from one place.\n\n"
        "ACCOUNT AND PRIVACY\n"
        "Create an account to unlock personalised features such as your reading list and event "
        "registrations. Read the full privacy policy inside the app under More > Privacy Policy.\n\n"
        "NASS Library is published by the National Assembly Library Trust Fund (NALTF), "
        "supporting public access to legislative and library information in Nigeria.",
    )

    pdf.subsection("3.3 Keywords (100 characters max, comma-separated)")
    pdf.field_block(
        "Keywords",
        "NASS,Nigeria,library,legislation,bills,National Assembly,NALTF,e-library,parliament,law",
        "Do not repeat the app name or category name. Avoid spaces after commas.",
    )

    pdf.subsection("3.4 What's New in Version 1.0.3")
    pdf.field_block(
        "Release Notes",
        "- Performance improvements and a smaller app download size.\n"
        "- Event registration and physical library visit registration.\n"
        "- Enhanced home screen with featured news, ads, and events.\n"
        "- Improved search across the e-library, bill tracker, and news.\n"
        "- Updated app icon, splash screen, and visual polish.\n"
        "- In-app privacy policy and general stability fixes.",
    )

    pdf.subsection("3.5 URLs and Contact")
    pdf.field_block("Support URL", "https://www.naltf.gov.ng", "Required. Must be a working public URL.")
    pdf.field_block("Marketing URL (optional)", "https://www.naltf.gov.ng", "Optional promotional website.")
    pdf.field_block(
        "Privacy Policy URL",
        "https://www.naltf.gov.ng/privacy-policy",
        "Required. Must match or supplement the in-app privacy policy. Confirm this URL is live before submission.",
    )
    pdf.field_block(
        "Copyright",
        "2026 National Assembly Library Trust Fund (NALTF)",
    )

    pdf.subsection("3.6 Categories")
    pdf.field_block("Primary Category", "Reference", "Alternative: Education or News.")
    pdf.field_block("Secondary Category (optional)", "Education")

    pdf.section("4. Screenshot and Preview Requirements")
    pdf.body("Apple requires screenshots for each supported device size you submit. Prepare at minimum:")
    for item in [
        "6.7-inch display (iPhone 15 Pro Max, 14 Pro Max) - 1290 x 2796 px",
        "6.5-inch display (iPhone 11 Pro Max, XS Max) - 1242 x 2688 px",
        "12.9-inch iPad Pro (3rd gen) - 2048 x 2732 px (if iPad screenshots are provided)",
    ]:
        pdf.bullet(item)
    pdf.ln(2)
    pdf.body("Recommended screenshot sequence:")
    for item in [
        "Home screen with news, events, and featured slider",
        "E-Library categories and resources",
        "Bill Tracker - bills, members, or assemblies",
        "Unified search results",
        "Physical library visit registration",
        "Event registration modal",
        "Privacy policy screen (demonstrates compliance)",
    ]:
        pdf.bullet(item)

    pdf.section("5. App Privacy Questionnaire (Data Collection)")
    pdf.body(
        "Complete the App Privacy section in App Store Connect based on actual data practices. "
        "Use the following as a starting guide and adjust if your production analytics differ."
    )
    privacy_rows = [
        ("Data Type", "Linked to User?", "Used For", "Notes"),
        ("Contact Info (name, email, phone)", "Yes", "App Functionality, Account Management", "Registration, profile, event and visit forms"),
        ("User Content (feedback, ID uploads)", "Yes", "App Functionality", "Optional government ID for library visit registration"),
        ("Identifiers (User ID)", "Yes", "App Functionality", "Account authentication token"),
        ("Usage Data (search queries, feature access)", "May be linked", "Analytics, App Functionality", "If server logs are retained"),
        ("Diagnostics (crash data)", "No", "App Functionality", "Only if crash reporting is enabled in production"),
    ]
    for i, row in enumerate(privacy_rows):
        pdf.set_font("Helvetica", "B" if i == 0 else "", 8)
        pdf.set_fill_color(235, 242, 238 if i == 0 else 255)
        pdf.cell(42, 6, row[0][:40], border=1, fill=True)
        pdf.cell(22, 6, row[1][:18], border=1, fill=True)
        pdf.cell(38, 6, row[2][:30], border=1, fill=True)
        pdf.cell(88, 6, row[3][:55], border=1, fill=True)
        pdf.ln()

    pdf.ln(2)
    pdf.body("Tracking: Indicate No unless you use cross-app advertising or third-party tracking for ads.")
    pdf.body("Privacy Policy: The in-app policy effective date is March 19, 2026. Contact: privacy@naltf.gov.ng")

    pdf.section("6. Age Rating")
    pdf.body("Based on current app content (informational, no user-generated public content, no gambling, no mature themes):")
    for item in [
        "Recommended rating: 4+ (made for all ages)",
        "No unrestricted web access beyond controlled in-app content",
        "No social networking features between users",
        "No location sharing required for core features",
        "Children under 13: app is not directed at children; account creation requires user-provided details",
    ]:
        pdf.bullet(item)

    pdf.section("7. Export Compliance")
    pdf.body(
        "When prompted during upload or in App Store Connect, answer that the app does NOT use "
        "encryption beyond standard HTTPS/TLS (ITSAppUsesNonExemptEncryption is set to false in Info.plist). "
        "No separate export documentation is typically required for standard HTTPS-only apps."
    )

    pdf.section("8. App Review Information")
    pdf.subsection("8.1 Demo Account (if login is required for review)")
    pdf.field_block(
        "Username / Email",
        "[Provide a dedicated review account email]",
        "Create a test account on production API before submission.",
    )
    pdf.field_block("Password", "[Provide review account password]")
    pdf.field_block(
        "Sign-in Required?",
        "Partially. Core browsing (news, bill tracker, public resources, FAQs) works without login. "
        "Reading list, profile, and some restricted resources require sign-in.",
    )

    pdf.subsection("8.2 Notes for App Review Team")
    pdf.field_block(
        "Review Notes",
        "NASS Library is the official National Assembly Library Trust Fund (NALTF) information app.\n\n"
        "Key flows to test:\n"
        "1. Home tab: latest news, ads, and upcoming events with pull-to-refresh.\n"
        "2. E-Library tab: categories, resources, reading list (login required), physical library visit registration.\n"
        "3. Bill Tracker tab: bills, members, and assemblies.\n"
        "4. More tab: global search, FAQs, in-app Privacy Policy, and profile/account.\n\n"
        "Physical library visit registration accepts optional ID document upload for in-person visit processing.\n"
        "Event registration supports both guest and signed-in users.\n\n"
        "The app connects to https://naltf.com/mobile/public/api for content and registration services.\n"
        "No special hardware, region lock, or subscription is required.",
    )

    pdf.subsection("8.3 Contact Information for Review")
    pdf.field_block("First Name / Last Name", "[App Store Connect contact name]")
    pdf.field_block("Phone Number", "[Support phone number with country code]")
    pdf.field_block("Email", "privacy@naltf.gov.ng")

    pdf.section("9. Build and Upload Reference")
    for item in [
        "Archive path: mobile/build/NASSLibrary.xcarchive",
        "IPA path: mobile/build/ipa/NASSLibrary.ipa",
        "Upload via Transporter or Xcode Organizer (Distribute App > App Store Connect)",
        "Before each upload: increment ios.buildNumber in mobile/app.json, then rebuild",
    ]:
        pdf.bullet(item)

    pdf.section("10. Feature Summary")
    features = [
        ("Latest News", "News posts, promotional ads, upcoming events, event registration"),
        ("E-Library", "Categories, digital resources, document preview, reading list"),
        ("Physical Library", "Visit registration with reference number, catalogue materials search"),
        ("Bill Tracker", "Bills, members, assemblies with detail views"),
        ("Search", "Unified search across library, bill tracker, news, and FAQs"),
        ("Account", "Register, login, profile management, secure token storage"),
        ("Privacy", "Full in-app privacy policy (NALTF, effective March 19, 2026)"),
    ]
    pdf.table_row("Module", "Capabilities", header=True)
    for mod, caps in features:
        pdf.table_row(mod, caps)

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    pdf.output(str(OUTPUT))
    print(f"Created: {OUTPUT}")


if __name__ == "__main__":
    build_pdf()
