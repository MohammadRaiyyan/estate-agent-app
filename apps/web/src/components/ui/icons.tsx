import type { IconTypes } from "solid-icons";
import {
  TbOutlineArrowDown,
  TbOutlineBath,
  TbOutlineBed,
  TbOutlineBook,
  TbOutlineCalculator,
  TbOutlineCalendar,
  TbOutlineChevronLeft,
  TbOutlineChevronRight,
  TbOutlineCircleCheck,
  TbOutlineDeviceDesktop,
  TbOutlineHome,
  TbOutlineInfoCircle,
  TbOutlineMapPin,
  TbOutlineMessages,
  TbOutlineMoon,
  TbOutlinePlayerStop,
  TbOutlinePlus,
  TbOutlineRuler2,
  TbOutlineSearch,
  TbOutlineSend,
  TbOutlineShieldCheck,
  TbOutlineSun,
  TbOutlineThumbDown,
  TbOutlineThumbUp,
  TbOutlineTrash,
  TbOutlineX,
} from "solid-icons/tb";

// solid-icons' svg takes no class, so a span carries size and color.
function decorative(Icon: IconTypes) {
  return (props: { class?: string }) => (
    <span aria-hidden="true" class={["inline-flex size-4 shrink-0", props.class]}>
      <Icon size="100%" />
    </span>
  );
}

export const ArrowDownIcon = decorative(TbOutlineArrowDown);
export const BathIcon = decorative(TbOutlineBath);
export const BedIcon = decorative(TbOutlineBed);
export const BookIcon = decorative(TbOutlineBook);
export const CalculatorIcon = decorative(TbOutlineCalculator);
export const CalendarIcon = decorative(TbOutlineCalendar);
export const ChevronLeftIcon = decorative(TbOutlineChevronLeft);
export const ChevronRightIcon = decorative(TbOutlineChevronRight);
export const CheckIcon = decorative(TbOutlineCircleCheck);
export const HomeIcon = decorative(TbOutlineHome);
export const InfoIcon = decorative(TbOutlineInfoCircle);
export const MapPinIcon = decorative(TbOutlineMapPin);
export const ChatsIcon = decorative(TbOutlineMessages);
export const TrashIcon = decorative(TbOutlineTrash);
export const MoonIcon = decorative(TbOutlineMoon);
export const PlusIcon = decorative(TbOutlinePlus);
export const RulerIcon = decorative(TbOutlineRuler2);
export const SearchIcon = decorative(TbOutlineSearch);
export const SendIcon = decorative(TbOutlineSend);
export const ShieldIcon = decorative(TbOutlineShieldCheck);
export const StopIcon = decorative(TbOutlinePlayerStop);
export const SunIcon = decorative(TbOutlineSun);
export const SystemIcon = decorative(TbOutlineDeviceDesktop);
export const ThumbDownIcon = decorative(TbOutlineThumbDown);
export const ThumbUpIcon = decorative(TbOutlineThumbUp);
export const CloseIcon = decorative(TbOutlineX);

export function HavenMark(props: { class?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" class={props.class} fill="none">
      <path
        d="M3.5 11.2 12 4l8.5 7.2V20a1 1 0 0 1-1 1h-4.75v-5.5h-5.5V21H4.5a1 1 0 0 1-1-1z"
        fill="currentColor"
      />
    </svg>
  );
}
