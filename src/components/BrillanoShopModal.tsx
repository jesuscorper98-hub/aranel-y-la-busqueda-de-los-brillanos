import React, { useState } from 'react';
import { FlaskConical, Heart, Sparkles, Sword, Wand2, Wind, X } from 'lucide-react';
import { BRILLANO_SHOP_CATALOG, MAX_ELIXIRS, getShopItemCurrentCost } from '../game/rules';
import type { BrillanoShopItemId, HudSnapshot } from '../game/types';

interface BrillanoShopModalProps {
  visible: boolean;
  hud: HudSnapshot;
  onPurchase: (itemId: BrillanoShopItemId) => { ok: boolean; reason?: string };
  onClose: () => void;
}

export const BrillanoShopModal: React.FC<BrillanoShopModalProps> = ({
  visible,
  hud,
  onPurchase,
  onClose,
}) => {
  const [feedback, setFeedback] = useState<string>('');

  if (!visible) return null;

  const getLevel = (id: BrillanoShopItemId): number | null => {
    if (id === 'sword') return hud.upgrades.swordLevel;
    if (id === 'staff') return hud.upgrades.staffLevel;
    if (id === 'vitality') return hud.upgrades.vitalityLevel;
    if (id === 'agility') return hud.upgrades.agilityLevel;
    return null;
  };

  const renderIcon = (id: BrillanoShopItemId) => {
    if (id === 'potion') return <Heart className="h-5 w-5 text-[#ff6b7a]" aria-hidden="true" />;
    if (id === 'elixir') return <FlaskConical className="h-5 w-5 text-[#6effb2]" aria-hidden="true" />;
    if (id === 'sword') return <Sword className="h-5 w-5 text-[#ffd257]" aria-hidden="true" />;
    if (id === 'staff') return <Wand2 className="h-5 w-5 text-[#66efff]" aria-hidden="true" />;
    if (id === 'agility') return <Wind className="h-5 w-5 text-[#88d8ff]" aria-hidden="true" />;
    return <Sparkles className="h-5 w-5 text-[#ffe17a]" aria-hidden="true" />;
  };

  const handleBuy = (id: BrillanoShopItemId, name: string) => {
    const res = onPurchase(id);
    if (res.ok) {
      setFeedback(`¡Has adquirido ${name}! Progreso guardado automáticamente.`);
      return;
    }
    if (res.reason === 'insufficient_funds') {
      setFeedback('No tienes suficientes monedas Brillano todavía.');
    } else if (res.reason === 'max_level') {
      setFeedback('Esta mejora ya está al nivel máximo.');
    } else if (res.reason === 'max_elixirs') {
      setFeedback(`Ya llevas el máximo de elixires de bolsillo (${MAX_ELIXIRS}).`);
    } else if (res.reason === 'full_health') {
      setFeedback('Tu salud ya está al máximo.');
    } else {
      setFeedback('No se pudo completar la compra.');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Bazar de Brillanos"
      data-testid="brillano-shop-modal"
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-4"
      style={{ backgroundColor: 'rgba(8, 10, 18, 0.82)' }}
    >
      <div className="fantasy-panel w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-xl p-4 sm:p-6">
        <div className="flex items-start justify-between gap-4 border-b border-[#e7c572]/25 pb-3">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold tracking-wider text-[#f7e2a4]">
              BAZAR Y MEJORAS DE BRILLANOS
            </h2>
            <p className="mt-0.5 text-xs text-[#d6cebc]">
              Invierte tus Brillanos en mejoras permanentes o elixires. Cada compra guarda tu partida automáticamente.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div
              data-testid="shop-brillanos-balance"
              className="flex items-center gap-1.5 rounded-lg border border-[#ffd257]/45 bg-[#121928] px-3 py-1.5 text-sm font-bold text-[#fff4cc] tabular-nums"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
                <circle cx="12" cy="12" r="9.5" fill="#2c2414" stroke="#ffd257" strokeWidth="1.8" />
                <polygon points="12,5 17,12 12,19 7,12" fill="#5ef0ff" />
              </svg>
              <span>{hud.brillanos}</span>
            </div>

            <button
              type="button"
              aria-label="Cerrar Bazar de Brillanos"
              onClick={onClose}
              className="fantasy-btn-secondary flex h-9 w-9 items-center justify-center rounded-md cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="mt-3.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
          {BRILLANO_SHOP_CATALOG.map((item) => {
            const level = getLevel(item.id);
            const isMaxed = level !== null && item.maxLevel !== undefined && level >= item.maxLevel;
            const isMaxElixirs = item.id === 'elixir' && hud.elixirs >= MAX_ELIXIRS;
            const cost = getShopItemCurrentCost(item.id, hud.upgrades);
            const isFullHpPotion = item.id === 'potion' && hud.playerHp >= hud.playerMaxHp;
            const canAfford = hud.brillanos >= cost;
            const disabled = isMaxed || isMaxElixirs || isFullHpPotion || !canAfford;

            return (
              <div
                key={item.id}
                data-testid={`shop-item-${item.id}`}
                className="flex flex-col justify-between rounded-lg border border-[#e7c572]/28 bg-[#121826]/90 p-3"
              >
                <div className="flex items-start gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#e7c572]/35 bg-[#1b2236]">
                    {renderIcon(item.id)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-xs sm:text-sm font-bold text-[#f7ebd0] truncate">
                        {item.name}
                      </h3>
                      {level !== null && item.maxLevel && (
                        <span className="text-[11px] font-semibold text-[#ffd257] whitespace-nowrap tabular-nums">
                          Nvl {level}/{item.maxLevel}
                        </span>
                      )}
                      {item.id === 'elixir' && (
                        <span className="text-[11px] font-semibold text-[#6effb2] whitespace-nowrap tabular-nums">
                          Llevas {hud.elixirs}/{MAX_ELIXIRS}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] sm:text-xs leading-snug text-[#cbc3b3]">
                      {item.description}
                    </p>
                  </div>
                </div>

                <div className="mt-2.5 flex items-center justify-between pt-2 border-t border-[#e7c572]/15">
                  <span className="text-xs font-semibold text-[#ffe28a] tabular-nums">
                    {isMaxed || isMaxElixirs ? 'Al máximo' : `${cost} Brillanos`}
                  </span>
                  <button
                    type="button"
                    data-testid={`shop-buy-${item.id}`}
                    disabled={disabled}
                    onClick={() => handleBuy(item.id, item.name)}
                    className={`rounded-md px-3 py-1 font-display text-xs font-bold tracking-wider transition-opacity ${
                      disabled
                        ? 'bg-[#222838] text-[#7c8599] border border-[#3a4256] cursor-not-allowed'
                        : 'fantasy-btn-primary cursor-pointer'
                    }`}
                  >
                    {isMaxed || isMaxElixirs
                      ? 'MÁXIMO'
                      : isFullHpPotion
                      ? 'SALUD LLENA'
                      : 'COMPRAR'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-[#8deeff] min-h-[1rem]">{feedback || 'Pulsa ○ / C / ESC para cerrar la tienda.'}</p>
          <button
            type="button"
            data-testid="shop-close-btn"
            onClick={onClose}
            className="fantasy-btn-secondary flex items-center gap-1.5 rounded-md px-4 py-2 font-display text-xs font-bold tracking-wider cursor-pointer"
          >
            <span className="text-[#ff8f8f]">○</span>
            <span>CERRAR TIENDA</span>
          </button>
        </div>
      </div>
    </div>
  );
};
