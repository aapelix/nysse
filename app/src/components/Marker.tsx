import { useStore } from "../store/store";

const borderMap: Record<string, string> = {
  bus: "border-[#5B88E2] dark:border-[#213C72]",
  tram: "border-[#E25B5E] dark:border-[#722122]",
};

const borderBMap: Record<string, string> = {
  bus: "border-b-[#5B88E2] dark:border-b-[#213C72]",
  tram: "border-b-[#E25B5E] dark:border-b-[#722122]",
};

export default function Marker({
  type,
  line,
  angle,
  color,
}: {
  type: "bus" | "tram" | "stop";
  line?: string;
  angle?: number;
  color?: string;
}) {
  const setInfoOpen = useStore((state) => state.setInfoOpen);

  if (type === "stop") {
    return (
      <div
        class="z-10 cursor-pointer select-none"
        onClick={() => setInfoOpen(true)}
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 20 20"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <rect width="20" height="20" rx="6" fill="#FFBDBD" />
          <path
            d="M12.7775 15.4167H9.99967M11.3886 15.4167V9.62963M11.3886 6.73611V5M14.1663 6.73611H7.2219L5.83301 8.18287L7.2219 9.62963H14.1663V6.73611Z"
            stroke="black"
            stroke-width="3"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </div>
    );
  }

  const borderClass = color ? color : borderMap[type];
  const borderBClass = color ? color : borderBMap[type];

  return (
    <div
      class="relative cursor-pointer select-none z-20"
      onClick={() => {
        setInfoOpen(true);
        console.log("marker clicked"); // not working; maybe set the maplibre marker .on("click") to do this instead
      }}
    >
      <div
        class={`bg-[#f0f0f0] dark:bg-[#222222] rounded-full flex items-center justify-center w-8 h-8 border-4 ${borderClass}`}
      >
        {line && <span class="text-xs font-black">{line}</span>}
      </div>

      {angle !== undefined && (
        <div
          style={{ transform: `translate(-50%, -100%) rotate(${angle}deg)` }}
          class="absolute left-1/2 top-1/2 w-0 h-0
             border-l-[6px] border-l-transparent
             border-r-[6px] border-r-transparent
             border-b-10 border-b-transparent
             origin-bottom"
        >
          <div
            class={`absolute left-1/2 top-1/2 w-0 h-0
               border-l-[6px] border-l-transparent
               border-r-[6px] border-r-transparent
               border-b-10 border-b-transparent
                ${borderBClass}
               -translate-x-1/2 -translate-y-[150%] origin-bottom`}
          />
        </div>
      )}
    </div>
  );
}
