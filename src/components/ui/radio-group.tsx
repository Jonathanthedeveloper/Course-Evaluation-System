import * as React from "react";
import { cn } from "@/lib/utils";

type RadioGroupContextValue = {
	name: string;
	value?: string;
	onValueChange?: (val: string) => void;
};

const RadioGroupContext = React.createContext<RadioGroupContextValue | null>(
	null,
);

type RadioGroupProps = React.ComponentProps<"div"> & {
	value?: string;
	defaultValue?: string;
	onValueChange?: (val: string) => void;
	name?: string;
};

export function RadioGroup({
	value,
	defaultValue,
	onValueChange,
	name,
	className,
	children,
	...props
}: RadioGroupProps) {
	const [internal, setInternal] = React.useState<string | undefined>(
		defaultValue,
	);
	const isControlled = value !== undefined;
	const selected = isControlled ? value : internal;

	const handleChange = React.useCallback(
		(val: string) => {
			if (!isControlled) setInternal(val);
			onValueChange?.(val);
		},
		[isControlled, onValueChange],
	);

	const uid = React.useId();
	const groupName = name ?? uid;

	return (
		<RadioGroupContext.Provider
			value={{ name: groupName, value: selected, onValueChange: handleChange }}
		>
			<div className={cn("grid gap-2", className)} role="radiogroup" {...props}>
				{children}
			</div>
		</RadioGroupContext.Provider>
	);
}

type RadioGroupItemProps = Omit<
	React.ComponentProps<"input">,
	"type" | "onChange"
> & {
	id?: string;
	value: string;
};

export function RadioGroupItem({
	className,
	value,
	id,
	...props
}: RadioGroupItemProps) {
	const ctx = React.useContext(RadioGroupContext);
	if (!ctx) throw new Error("RadioGroupItem must be used within RadioGroup");

	const checked = ctx.value === value;

	return (
		<input
			type="radio"
			id={id}
			name={ctx.name}
			value={value}
			checked={checked}
			onChange={(e) => ctx.onValueChange?.(e.target.value)}
			className={cn(
				"border-input text-primary focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 inline-flex size-4 items-center justify-center rounded-sm border shadow",
				className,
			)}
			{...props}
		/>
	);
}

export default RadioGroup;
