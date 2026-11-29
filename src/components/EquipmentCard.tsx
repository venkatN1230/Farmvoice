import { Check, Info, Minus } from 'lucide-react';
import type { EquipmentRecommendation, LanguageCode } from '../types';
import { TRANSLATIONS } from '../utils/farmvoice';

interface EquipmentCardProps {
  card: EquipmentRecommendation;
  language: LanguageCode;
}

export function EquipmentCard({ card, language }: EquipmentCardProps) {
  const t = TRANSLATIONS[language];

  return (
    <article className="rounded-2xl bg-[#F7F8F5] border border-[#DCE4D8] p-4 sm:p-5 space-y-3.5">
      <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1.5 border-b border-[#E2E8DF] pb-3">
        <h3 className="text-base sm:text-lg font-semibold text-[#1A261E]">{card.categoryName}</h3>
        <div className="text-sm font-semibold text-[#1B5E3A] tabular-nums shrink-0">
          {t.estimatedPriceLabel}: {card.estimatedPriceRange}
        </div>
      </div>

      <p className="text-sm sm:text-[15px] leading-relaxed text-[#2C3B31]">{card.simpleExplanation}</p>

      {card.keySpecs.length > 0 && (
        <div>
          <h4 className="text-xs font-semibold text-[#526056] mb-1.5">{t.specsLabel}</h4>
          <ul className="space-y-1">
            {card.keySpecs.map((spec, idx) => (
              <li key={idx} className="text-sm text-[#1A261E] tabular-nums flex items-start gap-2">
                <span className="text-[#1B5E3A] mt-1 text-xs" aria-hidden="true">
                  •
                </span>
                <span>{spec}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
        {card.advantages.length > 0 && (
          <div>
            <h4 className="text-xs font-semibold text-[#1B5E3A] mb-1.5">{t.advantagesLabel}</h4>
            <ul className="space-y-1">
              {card.advantages.map((adv, idx) => (
                <li key={idx} className="text-sm text-[#2C3B31] flex items-start gap-1.5">
                  <Check className="w-4 h-4 text-[#1B5E3A] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{adv}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {card.limitations.length > 0 && (
          <div>
            <h4 className="text-xs font-semibold text-[#854D0E] mb-1.5">{t.limitationsLabel}</h4>
            <ul className="space-y-1">
              {card.limitations.map((lim, idx) => (
                <li key={idx} className="text-sm text-[#44403C] flex items-start gap-1.5">
                  <Minus className="w-4 h-4 text-[#A16207] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{lim}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="pt-2 border-t border-[#E2E8DF] flex items-start gap-2 text-xs text-[#526056]">
        <Info className="w-3.5 h-3.5 text-[#A16207] shrink-0 mt-0.5" aria-hidden="true" />
        <span>{card.priceNote || t.priceDisclaimerDefault}</span>
      </div>
    </article>
  );
}
