export interface DeathRecapData {
  killer: string;
  reason: string;
  tip: string;
}

export function buildDeathRecap(killer: string, reason: string): DeathRecapData {
  let tip = "Utilisez votre Caméscope-Scanner (V / Clic D) pour diagnostiquer avant de purger.";
  if (killer.includes("Sillage")) {
    tip = "Le Sillage chasse au bruit et suit vos empreintes mouillées. Marchez accroupi sur les rebords secs ou activez une pompe de vidange pour l'affaiblir.";
  } else if (killer.includes("Écho")) {
    tip = "Ne fixez pas L'Écho au viseur VHS et ne purgez jamais un double-pic EMF : éteignez la lampe et détournez le regard 2 secondes, ou utilisez le Flash.";
  } else if (killer.includes("Colonne")) {
    tip = "La Colonne Nulle se fige dès que vous la regardez sous la lumière. Vérifiez vos arrières, réarmez les disjoncteurs ou fermez une porte coupe-feu.";
  } else if (killer.includes("Apnée")) {
    tip = "Surveillez votre jauge d'apnée lors de la plongée ou de La Déferlante et remontez sur une passerelle haute.";
  } else if (killer.includes("Confinement")) {
    tip = "Le confinement verrouille la Strate au bout du chrono. Si le temps presse, le monte-charge d'urgence s'ouvre dès 50% d'anomalies purgées ou à 8:00.";
  }
  return { killer, reason, tip };
}
