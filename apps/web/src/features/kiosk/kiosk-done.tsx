import { formatOrderNumber } from '@comanda/shared';
import { CircleCheck } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../../components/ui/button';

const BACK_TO_START_SECONDS = 25;

/** Final del pedido: número de retiro, QR para la reseña y vuelta automática al inicio. */
export function KioskDone({
  number,
  reviewUrl,
  onFinish,
}: {
  number: number;
  reviewUrl?: string;
  onFinish: () => void;
}) {
  const { t } = useTranslation();
  const [secondsLeft, setSecondsLeft] = useState(BACK_TO_START_SECONDS);
  const finish = useRef(onFinish);
  useEffect(() => {
    finish.current = onFinish;
  });

  useEffect(() => {
    const deadline = Date.now() + BACK_TO_START_SECONDS * 1000;
    const timer = setInterval(() => {
      const left = Math.ceil((deadline - Date.now()) / 1000);
      setSecondsLeft(Math.max(0, left));
      if (left <= 0) {
        clearInterval(timer);
        finish.current();
      }
    }, 250);
    return () => clearInterval(timer);
  }, []);

  return (
    <main className="grid min-h-dvh place-items-center p-6 text-center">
      <div className="w-full max-w-xl space-y-6">
        <div>
          <CircleCheck aria-hidden className="mx-auto size-16 text-emerald-600" />
          <h1 className="mt-4 text-3xl font-black tracking-tight text-balance">
            {t('kiosk.doneTitle')}
          </h1>
        </div>
        <div className="rounded-3xl bg-brand p-6 text-brand-contrast">
          <p className="font-semibold">{t('order.yourNumber')}</p>
          <p className="text-8xl font-black tracking-tight tabular-nums">
            {formatOrderNumber(number)}
          </p>
        </div>
        <p className="text-xl text-balance text-stone-700">{t('kiosk.doneText')}</p>
        {reviewUrl && (
          <figure className="mx-auto flex max-w-md items-center gap-5 rounded-3xl bg-white p-5 text-left shadow-sm ring-1 ring-stone-200">
            <QRCodeSVG
              value={reviewUrl}
              marginSize={0}
              title={t('kiosk.reviewText')}
              className="size-28 shrink-0"
            />
            <figcaption>
              <p className="text-lg font-bold">{t('kiosk.reviewTitle')}</p>
              <p className="text-stone-600">{t('kiosk.reviewText')}</p>
            </figcaption>
          </figure>
        )}
        <div>
          <Button size="xl" block onClick={onFinish}>
            {t('kiosk.newOrder')}
          </Button>
          <p className="mt-3 text-sm text-stone-500 tabular-nums">
            {t('kiosk.backIn', { count: secondsLeft })}
          </p>
        </div>
      </div>
    </main>
  );
}
