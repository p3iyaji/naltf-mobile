import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Platform,
  KeyboardAvoidingView,
} from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { Ionicons } from "@expo/vector-icons";
import { SearchBar } from "@/components/SearchBar";
import { getApiUrl, getPhysicalLibraryItemsUrl, physicalLibraryItemsHeaders } from "@/constants/env";
import { theme } from "@/constants/theme";
import {
  looksLikePhysicalLibraryBarcodeQuery,
  mergePhysicalLibraryItems,
  physicalLibraryItemMatchesQuery,
} from "@/lib/physicalLibrarySearch";
import {
  ensureLibraryVisitNotificationHandler,
  notifyLibraryVisitRegistrationSuccess,
} from "@/lib/libraryVisitRegistrationNotification";
import type { PhysicalLibraryCatalogItem } from "@/types/api";

type PickedDoc = { uri: string; name: string; mimeType: string | null };

const CATALOG_PREVIEW_PER_PAGE = 100;

export default function LibraryVisitScreen() {
  const [items, setItems] = useState<PhysicalLibraryCatalogItem[]>([]);
  const [itemsLoading, setItemsLoading] = useState(true);
  const [itemsError, setItemsError] = useState<string | null>(null);
  const [materialsSearch, setMaterialsSearch] = useState("");
  const [materialsLookupBusy, setMaterialsLookupBusy] = useState(false);

  const [firstName, setFirstName] = useState("");
  const [middleName, setMiddleName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [dob, setDob] = useState("");
  const [address, setAddress] = useState("");
  const [nationality, setNationality] = useState("");
  const [stateOfOrigin, setStateOfOrigin] = useState("");
  const [idDoc, setIdDoc] = useState<PickedDoc | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [formExpanded, setFormExpanded] = useState(true);

  const loadItems = useCallback(async () => {
    setItemsLoading(true);
    setItemsError(null);
    try {
      const res = await fetch(getPhysicalLibraryItemsUrl(1, CATALOG_PREVIEW_PER_PAGE), {
        headers: physicalLibraryItemsHeaders,
      });
      if (!res.ok) {
        throw new Error(`Catalog request failed (${res.status})`);
      }
      const json = (await res.json()) as unknown;
      if (!Array.isArray(json)) {
        setItems([]);
        return;
      }
      setItems(json as PhysicalLibraryCatalogItem[]);
    } catch (e) {
      setItemsError(e instanceof Error ? e.message : "Could not load catalog preview.");
      setItems([]);
    } finally {
      setItemsLoading(false);
    }
  }, []);

  const filteredMaterials = useMemo(
    () => items.filter((it) => physicalLibraryItemMatchesQuery(it, materialsSearch)),
    [items, materialsSearch],
  );

  const onMaterialsSearchSubmit = useCallback(async (q: string) => {
    if (!looksLikePhysicalLibraryBarcodeQuery(q)) {
      return;
    }
    setMaterialsLookupBusy(true);
    setItemsError(null);
    try {
      const res = await fetch(getPhysicalLibraryItemsUrl(1, 20, { externalId: q }), {
        headers: physicalLibraryItemsHeaders,
      });
      if (!res.ok) {
        throw new Error(`Barcode lookup failed (${res.status})`);
      }
      const json = (await res.json()) as unknown;
      if (!Array.isArray(json) || json.length === 0) {
        Alert.alert("No match", `No item found with barcode “${q}” in the catalog.`);
        return;
      }
      const found = json as PhysicalLibraryCatalogItem[];
      setItems((prev) => mergePhysicalLibraryItems(prev, found));
    } catch (e) {
      Alert.alert("Lookup error", e instanceof Error ? e.message : "Could not look up barcode.");
    } finally {
      setMaterialsLookupBusy(false);
    }
  }, []);

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  useEffect(() => {
    ensureLibraryVisitNotificationHandler();
  }, []);

  const pickId = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: ["image/*", "application/pdf"],
      copyToCacheDirectory: true,
    });
    if (result.canceled || !result.assets?.[0]) {
      return;
    }
    const a = result.assets[0];
    setIdDoc({
      uri: a.uri,
      name: a.name ?? "government-id",
      mimeType: a.mimeType ?? null,
    });
  };

  const submit = async () => {
    if (!firstName.trim() || !lastName.trim() || !email.trim() || !phone.trim()) {
      Alert.alert("Missing information", "Please fill in first name, last name, email, and phone.");
      return;
    }
    if (!dob.trim() || !address.trim() || !nationality.trim() || !stateOfOrigin.trim()) {
      Alert.alert("Missing information", "Please complete date of birth, address, nationality, and state of origin.");
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("first_name", firstName.trim());
      formData.append("middle_name", middleName.trim());
      formData.append("last_name", lastName.trim());
      formData.append("email", email.trim());
      formData.append("phone", phone.trim());
      formData.append("date_of_birth", dob.trim());
      formData.append("address", address.trim());
      formData.append("nationality", nationality.trim());
      formData.append("state_of_origin", stateOfOrigin.trim());

      if (idDoc) {
        formData.append("government_id", {
          uri: idDoc.uri,
          name: idDoc.name,
          type: idDoc.mimeType ?? "application/octet-stream",
        } as any);
      }

      const res = await fetch(getApiUrl("/library-visit-registrations"), {
        method: "POST",
        body: formData,
        headers: { Accept: "application/json" },
      });

      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg =
          typeof body === "object" && body && "message" in body && typeof (body as { message: string }).message === "string"
            ? (body as { message: string }).message
            : `Registration failed (${res.status})`;
        throw new Error(msg);
      }

      const payload = body as {
        data?: { registration_number?: string; next_steps?: string[] };
      };
      const registrationNumber =
        typeof payload.data?.registration_number === "string" ? payload.data.registration_number : null;
      const nextSteps = Array.isArray(payload.data?.next_steps)
        ? payload.data!.next_steps!.filter((s): s is string => typeof s === "string")
        : [];

      const alertLines: string[] = [];
      if (registrationNumber) {
        alertLines.push(`Your registration number: ${registrationNumber}`);
        alertLines.push("");
      }
      if (nextSteps.length > 0) {
        alertLines.push("Next steps:");
        nextSteps.forEach((step, i) => alertLines.push(`${i + 1}. ${step}`));
      } else {
        alertLines.push("Library staff will follow up with you about your visit.");
      }

      Alert.alert("Registration submitted", alertLines.join("\n"));

      if (registrationNumber) {
        void notifyLibraryVisitRegistrationSuccess({ registrationNumber, nextSteps });
      }
      setFirstName("");
      setMiddleName("");
      setLastName("");
      setEmail("");
      setPhone("");
      setDob("");
      setAddress("");
      setNationality("");
      setStateOfOrigin("");
      setIdDoc(null);
    } catch (e) {
      Alert.alert("Submission error", e instanceof Error ? e.message : "Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const field = (label: string, child: ReactNode) => (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      {child}
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={88}
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.intro}>
          Plan a visit to the physical library. Use the registration section below (you can collapse it to browse the
          catalog); scroll down for a sample of materials on the shelves (live data from the library catalog).
        </Text>

        <TouchableOpacity
          style={styles.formToggle}
          onPress={() => setFormExpanded((open) => !open)}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel={formExpanded ? "Collapse visit registration form" : "Expand visit registration form"}
          accessibilityState={{ expanded: formExpanded }}
        >
          <View>
            <Text style={styles.formToggleTitle}>Registration</Text>
            <Text style={styles.formToggleHint}>{formExpanded ? "Tap to hide the form" : "Tap to show the form"}</Text>
          </View>
          <Ionicons
            name={formExpanded ? "chevron-up" : "chevron-down"}
            size={24}
            color={theme.textMuted}
            style={styles.formToggleIcon}
          />
        </TouchableOpacity>

        {formExpanded ? (
          <>
            {field(
              "First name *",
              <TextInput style={styles.input} value={firstName} onChangeText={setFirstName} autoCapitalize="words" />
            )}
            {field("Middle name", <TextInput style={styles.input} value={middleName} onChangeText={setMiddleName} autoCapitalize="words" />)}
            {field(
              "Last name *",
              <TextInput style={styles.input} value={lastName} onChangeText={setLastName} autoCapitalize="words" />
            )}
            {field("Email *", <TextInput style={styles.input} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />)}
            {field("Phone *", <TextInput style={styles.input} value={phone} onChangeText={setPhone} keyboardType="phone-pad" />)}
            {field(
              "Date of birth *",
              <TextInput
                style={styles.input}
                value={dob}
                onChangeText={setDob}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={theme.placeholder}
              />
            )}
            {field(
              "Address *",
              <TextInput
                style={[styles.input, styles.inputMultiline]}
                value={address}
                onChangeText={setAddress}
                multiline
                textAlignVertical="top"
              />
            )}
            {field(
              "Nationality *",
              <TextInput style={styles.input} value={nationality} onChangeText={setNationality} autoCapitalize="words" />
            )}
            {field(
              "State of origin *",
              <TextInput style={styles.input} value={stateOfOrigin} onChangeText={setStateOfOrigin} autoCapitalize="words" />
            )}

            <Text style={styles.label}>Valid government-issued ID (photo or PDF)</Text>
            <TouchableOpacity style={styles.pickBtn} onPress={() => void pickId()}>
              <Text style={styles.pickBtnText}>{idDoc ? `Selected: ${idDoc.name}` : "Choose file…"}</Text>
            </TouchableOpacity>
            {idDoc ? (
              <TouchableOpacity onPress={() => setIdDoc(null)}>
                <Text style={styles.clearFile}>Remove file</Text>
              </TouchableOpacity>
            ) : null}

            <TouchableOpacity
              style={[styles.submitBtn, submitting && styles.submitBtnDisabled]}
              onPress={() => void submit()}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator color={theme.primaryContrast} />
              ) : (
                <Text style={styles.submitBtnText}>Submit registration</Text>
              )}
            </TouchableOpacity>
            <Text style={styles.footerNote}>
              * Required fields. Submissions are sent to the library team for visit coordination. ID uploads are optional but
              recommended.
            </Text>
          </>
        ) : null}

        <View style={styles.materialsDivider} />
        <Text style={styles.sectionTitleMaterials}>Our Catalog</Text>
        <Text style={styles.materialsHint}>
          Search title, author, ISBN, call number, or barcode in the loaded list ({CATALOG_PREVIEW_PER_PAGE} items). Submit
          the search to look up a barcode on the server if it is not in the list.
        </Text>
        <View style={styles.materialsSearchWrap}>
          <SearchBar
            compact
            placeholder="Search materials…"
            filterQuery={materialsSearch}
            onFilterQueryChange={setMaterialsSearch}
            onFilterSubmit={onMaterialsSearchSubmit}
          />
        </View>
        {materialsLookupBusy ? (
          <ActivityIndicator style={styles.itemsLoader} color={theme.accent} />
        ) : null}
        {itemsLoading ? (
          <ActivityIndicator style={styles.itemsLoader} color={theme.accent} />
        ) : itemsError ? (
          <Text style={styles.warn}>{itemsError}</Text>
        ) : items.length === 0 ? (
          <Text style={styles.muted}>No preview items returned.</Text>
        ) : filteredMaterials.length === 0 ? (
          <Text style={styles.muted}>No materials match “{materialsSearch.trim()}”. Try another term or refresh the list.</Text>
        ) : (
          <View style={styles.itemGrid}>
            {materialsSearch.trim() ? (
              <Text style={styles.materialsCount}>
                Showing {filteredMaterials.length} of {items.length}
              </Text>
            ) : null}
            {filteredMaterials.map((it, idx) => {
              const b = it.biblio;
              const titleRaw = b?.title?.trim() ?? "";
              const titleDisplay = titleRaw.replace(/\s*\/\s*$/, "").trim() || "Untitled";
              const year = b?.copyright_date ?? b?.publication_year ?? null;
              const pubParts = [b?.publication_place?.trim(), b?.publisher?.trim()].filter(Boolean);
              const publicationLine = pubParts.length ? pubParts.join(" ") : null;
              const availability =
                it.checked_out_date != null && it.checked_out_date !== ""
                  ? `Checked out (${it.checked_out_date})`
                  : "On shelf";

              return (
                <View key={`${it.item_id ?? it.external_id ?? idx}`} style={styles.itemCard}>
                  <Text style={styles.itemTitle} numberOfLines={4}>
                    {titleDisplay}
                  </Text>
                  {b?.subtitle ? (
                    <Text style={styles.itemSubtitle} numberOfLines={2}>
                      {b.subtitle}
                    </Text>
                  ) : null}
                  {b?.author ? (
                    <Text style={styles.itemAuthor} numberOfLines={2}>
                      {b.author}
                    </Text>
                  ) : null}
                  {publicationLine ? (
                    <Text style={styles.itemMeta} numberOfLines={3}>
                      {publicationLine}
                      {year != null ? ` · ${year}` : ""}
                    </Text>
                  ) : year != null ? (
                    <Text style={styles.itemMeta}>{year}</Text>
                  ) : null}
                  {b?.isbn ? (
                    <Text style={styles.itemMeta}>ISBN: {b.isbn}</Text>
                  ) : b?.issn ? (
                    <Text style={styles.itemMeta}>ISSN: {b.issn}</Text>
                  ) : null}
                  {b?.pages ? <Text style={styles.itemMeta}>Extent: {b.pages}</Text> : null}
                  {b?.series_title ? (
                    <Text style={styles.itemMeta} numberOfLines={2}>
                      Series: {b.series_title}
                    </Text>
                  ) : null}

                  <Text style={styles.itemCall} numberOfLines={2}>
                    Call number: {it.callnumber ?? "—"}
                  </Text>
                  <Text style={styles.itemMeta}>
                    Barcode: {it.external_id ?? "—"}
                    {it.copy_number != null && it.copy_number !== "" ? ` · Copy ${it.copy_number}` : ""}
                  </Text>
                  <Text style={styles.itemMeta}>
                    {it.effective_item_type_id ?? it.item_type_id ?? "—"} · {it.holding_library_id ?? it.home_library_id ?? "—"}
                    {it.location ? ` · ${it.location}` : ""}
                  </Text>
                  {it.acquisition_date ? (
                    <Text style={styles.itemMeta}>Acquired: {it.acquisition_date}</Text>
                  ) : null}
                  <Text style={styles.itemAvailability}>{availability}</Text>
                  {it.public_notes ? (
                    <Text style={styles.itemNotes} numberOfLines={4}>
                      Note: {it.public_notes}
                    </Text>
                  ) : null}
                  {b?.notes ? (
                    <Text style={styles.itemNotes} numberOfLines={3}>
                      {b.notes}
                    </Text>
                  ) : null}
                  {it.biblio_id != null ? (
                    <Text style={styles.itemBiblio}>Biblio #{it.biblio_id}</Text>
                  ) : null}
                </View>
              );
            })}
          </View>
        )}

        <TouchableOpacity style={styles.refreshBtn} onPress={() => void loadItems()} disabled={itemsLoading}>
          <Text style={styles.refreshBtnText}>{itemsLoading ? "Loading…" : "Refresh catalog preview"}</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: theme.background },
  scroll: { flex: 1 },
  scrollContent: { padding: 20, paddingBottom: 40 },
  intro: { fontSize: 15, lineHeight: 22, color: theme.text, marginBottom: 20 },
  formToggle: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: theme.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.border,
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginBottom: 12,
    marginTop: 4,
  },
  formToggleTitle: { fontSize: 18, fontWeight: "700", color: theme.text },
  formToggleHint: { fontSize: 13, color: theme.textMuted, marginTop: 4 },
  formToggleIcon: { marginLeft: 12 },
  materialsDivider: {
    height: 1,
    backgroundColor: theme.border,
    marginTop: 28,
    marginBottom: 8,
  },
  sectionTitleMaterials: { fontSize: 18, fontWeight: "700", color: theme.text, marginBottom: 8, marginTop: 4 },
  materialsHint: { fontSize: 13, color: theme.textMuted, marginBottom: 10, lineHeight: 18 },
  materialsSearchWrap: { marginTop: 4, marginBottom: 12 },
  materialsCount: { fontSize: 13, fontWeight: "600", color: theme.textMuted, marginBottom: 8 },
  itemsLoader: { marginVertical: 16 },
  warn: { color: theme.accent, marginBottom: 12 },
  muted: { color: theme.textMuted, marginBottom: 12 },
  itemGrid: { gap: 10 },
  itemCard: {
    backgroundColor: theme.surface,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: theme.border,
  },
  itemTitle: { fontSize: 17, fontWeight: "700", color: theme.text, lineHeight: 22 },
  itemSubtitle: { fontSize: 14, fontWeight: "400", color: theme.textMuted, marginTop: 6 },
  itemAuthor: { fontSize: 15, fontWeight: "700", color: theme.text, marginTop: 8 },
  itemCall: { fontSize: 14, fontWeight: "400", color: theme.textMuted, marginTop: 8 },
  itemMeta: { fontSize: 13, fontWeight: "400", color: theme.textMuted, marginTop: 4 },
  itemAvailability: { fontSize: 13, fontWeight: "400", color: theme.primary, marginTop: 6 },
  itemNotes: { fontSize: 12, fontWeight: "400", color: theme.textMuted, marginTop: 6 },
  itemBiblio: { fontSize: 12, fontWeight: "400", color: theme.placeholder, marginTop: 6 },
  refreshBtn: {
    alignSelf: "flex-start",
    marginTop: 14,
    marginBottom: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: theme.border,
  },
  refreshBtnText: { fontSize: 14, fontWeight: "600", color: theme.text },
  field: { marginBottom: 14 },
  label: { fontSize: 13, fontWeight: "600", color: theme.textMuted, marginBottom: 6 },
  input: {
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: Platform.OS === "ios" ? 14 : 10,
    fontSize: 16,
    color: theme.text,
  },
  inputMultiline: { minHeight: 100, paddingTop: 12 },
  pickBtn: {
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.primary,
    borderRadius: 10,
    padding: 14,
    marginBottom: 8,
  },
  pickBtnText: { fontSize: 15, color: theme.primary, fontWeight: "600" },
  clearFile: { fontSize: 14, color: theme.textMuted, marginBottom: 16 },
  submitBtn: {
    backgroundColor: theme.primary,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: "center",
    marginTop: 8,
  },
  submitBtnDisabled: { opacity: 0.7 },
  submitBtnText: { color: theme.primaryContrast, fontSize: 17, fontWeight: "700" },
  footerNote: { fontSize: 12, color: theme.placeholder, marginTop: 16, lineHeight: 18 },
});
