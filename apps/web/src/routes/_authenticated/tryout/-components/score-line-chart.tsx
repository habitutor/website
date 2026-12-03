import { CartesianGrid, LabelList, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatTanggal, type TitikSkor } from "./progress-format";

// Nilai warna sama dengan token sunrise.css. Atribut SVG tidak bisa membaca variabel CSS.
const BIRU = "#2c68fa";
const GARIS_BANTU = "#e3e9f5";
const TEKS_SAMAR = "#525c7d";
const TEKS = "#14224e";
const PERMUKAAN = "#ffffff";

const SKALA = [200, 800] as const;
const GARIS_SKALA = [200, 400, 600, 800];

type KeteranganProps = { active?: boolean; payload?: ReadonlyArray<{ payload?: TitikSkor }> };

function Keterangan({ active, payload }: KeteranganProps) {
  const titik = payload?.[0]?.payload;
  if (!active || !titik) return null;

  return (
    <div className="max-w-56 rounded-sr-sm border border-sr-line bg-white px-3 py-2 shadow-sr-2">
      <p className="text-lg leading-none font-extrabold text-sr-ink tabular-nums">{titik.skor}</p>
      <p className="mt-1 text-xs leading-snug font-semibold text-sr-ink-2">{titik.judul}</p>
      <p className="text-xs text-sr-muted">{formatTanggal(titik.waktu)}</p>
    </div>
  );
}

/** Grafik garis skor total. Dimuat terpisah supaya halaman try out tidak ikut mengunduh recharts. */
export default function ScoreLineChart({ titik }: { titik: TitikSkor[] }) {
  const terakhir = titik.length - 1;

  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={titik} margin={{ top: 22, right: 22, bottom: 4, left: 0 }} accessibilityLayer>
        <CartesianGrid vertical={false} stroke={GARIS_BANTU} />
        <XAxis
          dataKey="nomor"
          tickLine={false}
          axisLine={{ stroke: GARIS_BANTU }}
          tick={{ fill: TEKS_SAMAR, fontSize: 12 }}
          interval="preserveStartEnd"
          minTickGap={12}
        />
        <YAxis
          domain={SKALA}
          ticks={GARIS_SKALA}
          width={36}
          tickLine={false}
          axisLine={false}
          tick={{ fill: TEKS_SAMAR, fontSize: 12 }}
        />
        <Tooltip
          content={({ active, payload }) => <Keterangan active={active} payload={payload} />}
          cursor={{ stroke: TEKS_SAMAR, strokeWidth: 1 }}
          isAnimationActive={false}
        />
        <Line
          type="linear"
          dataKey="skor"
          stroke={BIRU}
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
          dot={{ r: 4, fill: BIRU, stroke: PERMUKAAN, strokeWidth: 2 }}
          activeDot={{ r: 6, fill: BIRU, stroke: PERMUKAAN, strokeWidth: 2 }}
          isAnimationActive={false}
        >
          <LabelList
            position="top"
            offset={10}
            fill={TEKS}
            fontSize={13}
            fontWeight={800}
            // Hanya titik terakhir yang diberi angka; titik lain dibaca lewat tooltip dan tabel.
            // Jangan isi dataKey di sini: recharts mengabaikan valueAccessor kalau dataKey ada.
            valueAccessor={(entry, index) => (index === terakhir ? (entry.value as number) : undefined)}
          />
        </Line>
      </LineChart>
    </ResponsiveContainer>
  );
}
