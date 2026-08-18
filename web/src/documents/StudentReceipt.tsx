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

const styles = StyleSheet.create({
  page: {
    padding: 22,
    fontFamily: 'Instrument Sans',
    fontSize: 10,
    color: INK,
  },
  paper: {
    borderWidth: 2,
    borderColor: MAROON,
    padding: 18,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    borderBottomWidth: 2,
    borderBottomColor: MAROON,
    paddingBottom: 10,
  },
  mark: { width: 56, height: 44 },
  headerText: { flex: 1, textAlign: 'center' },
  instituteName: {
    fontFamily: 'Archivo',
    fontWeight: 700,
    fontSize: 14,
    color: MAROON,
    letterSpacing: -0.3,
  },
  instituteSub: { fontFamily: 'Archivo', fontWeight: 700, fontSize: 10, color: MAROON },
  addressLine: { fontSize: 8, marginTop: 4, color: '#333333' },
  banner: {
    backgroundColor: INK,
    color: '#FFFFFF',
    textAlign: 'center',
    fontFamily: 'Archivo',
    fontWeight: 700,
    fontSize: 12,
    letterSpacing: 2,
    paddingVertical: 5,
    marginVertical: 10,
  },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', fontSize: 9, marginBottom: 12 },
  mono: { fontFamily: 'IBM Plex Mono', fontWeight: 500 },
  fieldRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginBottom: 10 },
  fieldLabel: { fontSize: 9, width: 90 },
  fieldValue: {
    flex: 1,
    fontSize: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#444444',
    borderBottomStyle: 'dotted',
    paddingBottom: 2,
  },
  summaryBox: { borderWidth: 1, borderColor: '#BBBBBB', marginTop: 8 },
  summaryHead: {
    backgroundColor: '#F1F1F1',
    padding: 5,
    fontSize: 8,
    fontWeight: 700,
    letterSpacing: 1,
    textTransform: 'uppercase',
    borderBottomWidth: 1,
    borderBottomColor: '#BBBBBB',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 5,
    fontSize: 9,
  },
  summaryTotal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 5,
    fontSize: 9,
    fontWeight: 700,
    color: '#C1121F',
    borderTopWidth: 1,
    borderTopColor: '#DDDDDD',
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginTop: 20,
  },
  amountBox: { borderWidth: 2, borderColor: INK, padding: 8, minWidth: 100 },
  amountLabel: { fontSize: 8, letterSpacing: 1 },
  amountValue: { fontFamily: 'IBM Plex Mono', fontWeight: 500, fontSize: 15, marginTop: 2 },
  stamp: {
    borderWidth: 2,
    borderColor: MAROON,
    padding: 8,
    color: MAROON,
    opacity: 0.6,
    textAlign: 'center',
  },
  stampText: { fontFamily: 'Archivo', fontWeight: 700, fontSize: 11, letterSpacing: 1 },
  stampDate: { fontFamily: 'IBM Plex Mono', fontSize: 8, marginTop: 2 },
  signature: { textAlign: 'center', minWidth: 110 },
  signatureLine: {
    borderTopWidth: 1,
    borderTopColor: INK,
    paddingTop: 4,
    fontSize: 8,
    marginTop: 34,
  },
});

const MODE_LABEL: Record<string, string> = {
  cash: 'Cash',
  upi: 'UPI',
  cheque: 'Cheque',
  bank_transfer: 'Bank transfer',
};

export interface StudentReceiptProps {
  payment: Payment;
  totalFee: number;
  totalPaid: number;
  balance: number;
}

export function StudentReceipt({ payment, totalFee, totalPaid, balance }: StudentReceiptProps) {
  return (
    <Document>
      <Page size="A5" style={styles.page}>
        <View style={styles.paper}>
          <View style={styles.headerRow}>
            <Image src={elaMark} style={styles.mark} />
            <View style={styles.headerText}>
              <Text style={styles.instituteName}>ENGLISH LEARNING ACADEMY</Text>
              <Text style={styles.instituteSub}>&amp; STUDY ABROAD CONSULTANCY</Text>
              <Text style={styles.addressLine}>
                {INSTITUTE.address} · {INSTITUTE.phones.join(' / ')}
              </Text>
            </View>
          </View>

          <Text style={styles.banner}>PAYMENT RECEIPT</Text>

          <View style={styles.metaRow}>
            <Text>
              No. <Text style={[styles.mono, { color: '#C1121F' }]}>{payment.receiptNo}</Text>
            </Text>
            <Text>
              Date <Text style={styles.mono}>{formatDate(payment.paidOn)}</Text>
            </Text>
          </View>

          <View>
            <View style={styles.fieldRow}>
              <Text style={styles.fieldLabel}>Received from</Text>
              <Text style={[styles.fieldValue, { fontWeight: 500 }]}>{payment.studentName}</Text>
            </View>
            <View style={styles.fieldRow}>
              <Text style={styles.fieldLabel}>Course for</Text>
              <Text style={styles.fieldValue}>{payment.courseLabel}</Text>
            </View>
            <View style={styles.fieldRow}>
              <Text style={styles.fieldLabel}>Rupees in words</Text>
              <Text style={styles.fieldValue}>{numberToWords(payment.total)}</Text>
            </View>
            <View style={styles.fieldRow}>
              <Text style={styles.fieldLabel}>Paid by</Text>
              <Text style={styles.fieldValue}>{MODE_LABEL[payment.mode] ?? payment.mode}</Text>
            </View>
          </View>

          <View style={styles.summaryBox}>
            <Text style={styles.summaryHead}>Account summary</Text>
            <View style={styles.summaryRow}>
              <Text>Total course fee</Text>
              <Text style={styles.mono}>{formatCurrency(totalFee)}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text>Total paid (including this)</Text>
              <Text style={styles.mono}>{formatCurrency(totalPaid)}</Text>
            </View>
            <View style={styles.summaryTotal}>
              <Text>Balance pending</Text>
              <Text style={styles.mono}>{formatCurrency(balance)}</Text>
            </View>
          </View>

          <View style={styles.footerRow}>
            <View style={styles.amountBox}>
              <Text style={styles.amountLabel}>Rs.</Text>
              <Text style={styles.amountValue}>{formatCurrency(payment.total)}</Text>
            </View>
            <View style={styles.stamp}>
              <Text style={styles.stampText}>PAID</Text>
              <Text style={styles.stampDate}>{formatDate(payment.paidOn)}</Text>
            </View>
            <View style={styles.signature}>
              <Text style={styles.signatureLine}>Authorised signatory</Text>
            </View>
          </View>
        </View>
      </Page>
    </Document>
  );
}
