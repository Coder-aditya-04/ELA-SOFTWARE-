import { Document, Page, View, Text, Image, StyleSheet } from '@react-pdf/renderer';
import type { Payment } from '@ela/shared';
import { registerDocumentFonts } from './fonts';
import { numberToWords } from '../lib/numberToWords';
import { formatCurrency, formatDate } from '../lib/format';
import { INSTITUTE } from '../config/institute';
import elaMark from '../assets/ela-mark.png?inline';

registerDocumentFonts();

const INK = '#111111';
const MAROON = '#7A1229';
const NAVY = '#0A1F3C';

const styles = StyleSheet.create({
  page: {
    padding: 28,
    fontFamily: 'Instrument Sans',
    fontSize: 9,
    color: INK,
  },
  paper: { borderWidth: 2, borderColor: INK },
  headBar: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: INK },
  headLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRightWidth: 1,
    borderRightColor: INK,
  },
  mark: { width: 40, height: 32 },
  instituteName: { fontFamily: 'Archivo', fontWeight: 700, fontSize: 11, color: MAROON },
  instituteSub: { fontSize: 8, color: MAROON },
  docTitle: {
    width: 160,
    padding: 10,
    justifyContent: 'center',
    alignItems: 'center',
    fontFamily: 'Archivo',
    fontWeight: 700,
    fontSize: 13,
    letterSpacing: 1.5,
    color: MAROON,
  },
  metaRow: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: INK },
  metaCell: { flex: 1, padding: 8, borderRightWidth: 1, borderRightColor: INK },
  metaCellLast: { flex: 1, padding: 8 },
  mono: { fontFamily: 'IBM Plex Mono', fontWeight: 500 },
  billRow: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: INK },
  billCell: { flex: 1, padding: 10, borderRightWidth: 1, borderRightColor: INK },
  billCellLast: { flex: 1, padding: 10 },
  billLabel: { fontSize: 8, letterSpacing: 1, textTransform: 'uppercase', color: '#555555', marginBottom: 4 },
  billName: { fontWeight: 700, fontSize: 10 },
  billLine: { marginTop: 3, lineHeight: 1.4 },
  table: { width: '100%' },
  tableHeadRow: { flexDirection: 'row', backgroundColor: NAVY },
  th: {
    color: '#FFFFFF',
    fontSize: 8,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    padding: 6,
    borderRightWidth: 1,
    borderRightColor: INK,
  },
  tableRow: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: INK },
  td: { padding: 8, borderRightWidth: 1, borderRightColor: INK, fontSize: 9 },
  tdLast: { padding: 8, fontSize: 9 },
  totalsRow: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: INK },
  wordsCell: { flex: 1, padding: 10, borderRightWidth: 1, borderRightColor: INK },
  totalsCell: { width: 200 },
  totalsLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#DDDDDD',
  },
  totalsFinal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 7,
    backgroundColor: NAVY,
    color: '#FFFFFF',
    fontWeight: 700,
  },
  stamp: {
    marginTop: 14,
    alignSelf: 'flex-start',
    borderWidth: 2,
    borderColor: MAROON,
    padding: 6,
    color: MAROON,
    opacity: 0.6,
  },
  stampText: { fontFamily: 'Archivo', fontWeight: 700, fontSize: 10, letterSpacing: 1 },
  stampSub: { fontFamily: 'IBM Plex Mono', fontSize: 7, marginTop: 2 },
  declarationRow: { padding: 10, borderBottomWidth: 1, borderBottomColor: INK },
  declarationLabel: { fontSize: 8, letterSpacing: 1, textTransform: 'uppercase', color: '#555555', marginBottom: 3 },
  declarationText: { fontSize: 8, lineHeight: 1.4, color: '#333333' },
  bottomRow: { flexDirection: 'row' },
  bankCell: { flex: 1, padding: 10, borderRightWidth: 1, borderRightColor: INK },
  signCell: {
    width: 200,
    padding: 10,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  signLine: { borderTopWidth: 1, borderTopColor: INK, paddingTop: 4, fontSize: 8, marginTop: 34, width: '100%', textAlign: 'center' },
});

export interface TaxInvoiceProps {
  payment: Payment;
}

export function TaxInvoice({ payment }: TaxInvoiceProps) {
  const half = payment.cgst || payment.sgst; // Maharashtra split
  const interState = payment.igst > 0;

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.paper}>
          <View style={styles.headBar}>
            <View style={styles.headLeft}>
              <Image src={elaMark} style={styles.mark} />
              <View>
                <Text style={styles.instituteName}>ENGLISH LEARNING ACADEMY</Text>
                <Text style={styles.instituteSub}>&amp; Study Abroad Consultancy</Text>
              </View>
            </View>
            <View style={styles.docTitle}>
              <Text>TAX INVOICE</Text>
            </View>
          </View>

          <View style={styles.metaRow}>
            <View style={styles.metaCell}>
              <Text>
                Bill No. <Text style={styles.mono}>{payment.invoiceNo}</Text>
              </Text>
            </View>
            <View style={styles.metaCell}>
              <Text>
                Invoice date <Text style={styles.mono}>{formatDate(payment.paidOn)}</Text>
              </Text>
            </View>
            <View style={styles.metaCellLast}>
              <Text>
                Place of supply <Text style={styles.mono}>{payment.studentState}</Text>
              </Text>
            </View>
          </View>

          <View style={styles.billRow}>
            <View style={styles.billCell}>
              <Text style={styles.billLabel}>Billing from</Text>
              <Text style={styles.billName}>{INSTITUTE.legalName}</Text>
              <Text style={styles.billLine}>
                {INSTITUTE.address.split(',').slice(-3).join(',').trim()}
              </Text>
              <Text style={[styles.billLine, styles.mono]}>GSTIN {INSTITUTE.gstin}</Text>
              <Text style={[styles.billLine, styles.mono]}>PAN {INSTITUTE.pan}</Text>
            </View>
            <View style={styles.billCellLast}>
              <Text style={styles.billLabel}>Billing to</Text>
              <Text style={styles.billName}>{payment.studentName}</Text>
              <Text style={styles.billLine}>
                {payment.studentCity}
                {payment.studentCity ? ', ' : ''}
                {payment.studentState}
              </Text>
              <Text style={[styles.billLine, styles.mono]}>{payment.studentContact}</Text>
              <Text style={styles.billLine}>
                Mode of payment: {payment.mode.replace('_', ' ')}
              </Text>
            </View>
          </View>

          <View style={styles.table}>
            <View style={styles.tableHeadRow}>
              <Text style={[styles.th, { width: 28 }]}>Sr</Text>
              <Text style={[styles.th, { flex: 1 }]}>Particulars</Text>
              <Text style={[styles.th, { width: 70 }]}>HSN/SAC</Text>
              <Text style={[styles.th, { width: 55, textAlign: 'right' }]}>GST %</Text>
              <Text style={[styles.th, { width: 75, textAlign: 'right' }]}>GST amount</Text>
              <Text style={[styles.th, { width: 85, textAlign: 'right', borderRightWidth: 0 }]}>
                Amount
              </Text>
            </View>
            <View style={styles.tableRow}>
              <Text style={[styles.td, { width: 28, fontFamily: 'IBM Plex Mono' }]}>1</Text>
              <Text style={[styles.td, { flex: 1 }]}>{payment.courseLabel} — coaching &amp; consultancy fee</Text>
              <Text style={[styles.td, { width: 70, fontFamily: 'IBM Plex Mono' }]}>
                {payment.sac ?? ''}
              </Text>
              <Text style={[styles.td, { width: 55, textAlign: 'right', fontFamily: 'IBM Plex Mono' }]}>
                {payment.gstRate}%
              </Text>
              <Text style={[styles.td, { width: 75, textAlign: 'right', fontFamily: 'IBM Plex Mono' }]}>
                {formatCurrency(payment.cgst + payment.sgst + payment.igst)}
              </Text>
              <Text style={[styles.tdLast, { width: 85, textAlign: 'right', fontFamily: 'IBM Plex Mono' }]}>
                {formatCurrency(payment.taxable)}
              </Text>
            </View>
          </View>

          <View style={styles.totalsRow}>
            <View style={styles.wordsCell}>
              <Text style={styles.billLabel}>Amount in words</Text>
              <Text style={{ marginTop: 4, fontWeight: 500 }}>{numberToWords(payment.total)}</Text>
              <View style={styles.stamp}>
                <Text style={styles.stampText}>TAX INVOICE</Text>
                <Text style={styles.stampSub}>{INSTITUTE.gstin}</Text>
              </View>
            </View>
            <View style={styles.totalsCell}>
              <View style={styles.totalsLine}>
                <Text>Sub total</Text>
                <Text style={styles.mono}>{formatCurrency(payment.taxable)}</Text>
              </View>
              {interState ? (
                <View style={styles.totalsLine}>
                  <Text>IGST</Text>
                  <Text style={styles.mono}>{formatCurrency(payment.igst)}</Text>
                </View>
              ) : (
                <>
                  <View style={styles.totalsLine}>
                    <Text>CGST</Text>
                    <Text style={styles.mono}>{formatCurrency(half)}</Text>
                  </View>
                  <View style={styles.totalsLine}>
                    <Text>SGST</Text>
                    <Text style={styles.mono}>{formatCurrency(half)}</Text>
                  </View>
                </>
              )}
              <View style={styles.totalsFinal}>
                <Text>Total</Text>
                <Text style={styles.mono}>{formatCurrency(payment.total)}</Text>
              </View>
            </View>
          </View>

          <View style={styles.declarationRow}>
            <Text style={styles.declarationLabel}>Declaration</Text>
            <Text style={styles.declarationText}>
              We declare that this invoice shows the actual price of the services described and
              that all particulars are true and correct.
            </Text>
          </View>

          <View style={styles.bottomRow}>
            <View style={styles.bankCell}>
              <Text style={styles.billLabel}>Bank details</Text>
              <Text style={styles.billLine}>
                {INSTITUTE.bank.name} — {INSTITUTE.bank.branch}
              </Text>
              <Text style={[styles.billLine, styles.mono]}>A/c {INSTITUTE.bank.accountNo}</Text>
              <Text style={[styles.billLine, styles.mono]}>IFSC {INSTITUTE.bank.ifsc}</Text>
            </View>
            <View style={styles.signCell}>
              <Text style={styles.signLine}>For English Learning Academy</Text>
            </View>
          </View>
        </View>
      </Page>
    </Document>
  );
}
