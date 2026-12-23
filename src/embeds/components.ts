const ACTION_ROW_TYPE = 1;
const BUTTON_TYPE = 2;
const CONTAINER_TYPE = 17;

const BUTTON_SECONDARY = 2;
const BUTTON_DANGER = 4;
const BUTTON_LINK = 5;
const BUTTON_PREMIUM = 6;

const MAX_CONTAINER_CHILDREN = 10;

function serializeComponent(component: any): any {
  if (
    component &&
    typeof component.toJSON === "function"
  ) {
    return component.toJSON();
  }

  return structuredClone(component);
}

function normalizeButtonStyles(component: any): void {
  if (!component || typeof component !== "object") {
    return;
  }

  if (Array.isArray(component)) {
    for (const child of component) {
      normalizeButtonStyles(child);
    }

    return;
  }

  if (
    component.type === BUTTON_TYPE &&
    typeof component.style === "number"
  ) {
    const protectedStyles = [
      BUTTON_DANGER,
      BUTTON_LINK,
      BUTTON_PREMIUM,
    ];

    if (!protectedStyles.includes(component.style)) {
      component.style = BUTTON_SECONDARY;
    }
  }

  /*
   * معالجة المكونات الموجودة داخل Containers
   * وAction Rows وأي مكون يحتوي على children.
   */
  if (Array.isArray(component.components)) {
    for (const child of component.components) {
      normalizeButtonStyles(child);
    }
  }

  /*
   * بعض مكونات Components V2 تسمح بزر
   * داخل Section Accessory بدل Action Row.
   */
  if (component.accessory) {
    normalizeButtonStyles(component.accessory);
  }

  /*
   * دعم المكونات التي تحتوي على أكثر من accessory.
   */
  if (Array.isArray(component.accessories)) {
    for (const accessory of component.accessories) {
      normalizeButtonStyles(accessory);
    }
  }
}

function createContainer(children: any[] = []): any {
  return {
    type: CONTAINER_TYPE,
    components: children,
  };
}

function splitIntoContainers(
  components: any[],
): any[] {
  const containers: any[] = [];

  for (
    let index = 0;
    index < components.length;
    index += MAX_CONTAINER_CHILDREN
  ) {
    containers.push(
      createContainer(
        components.slice(
          index,
          index + MAX_CONTAINER_CHILDREN,
        ),
      ),
    );
  }

  return containers;
}

export function mergeActionRowsIntoContainers(
  input: readonly unknown[],
): any[] {
  if (!Array.isArray(input) || input.length === 0) {
    return [];
  }

  const serialized = input.map(serializeComponent);

  for (const component of serialized) {
    normalizeButtonStyles(component);
  }

  const actionRows = serialized.filter(
    (component) =>
      component?.type === ACTION_ROW_TYPE,
  );

  if (actionRows.length === 0) {
    return serialized;
  }

  const output = serialized.filter(
    (component) =>
      component?.type !== ACTION_ROW_TYPE,
  );

  let containerIndex = -1;

  for (
    let index = output.length - 1;
    index >= 0;
    index--
  ) {
    if (output[index]?.type === CONTAINER_TYPE) {
      containerIndex = index;
      break;
    }
  }

  /*
   * لو مفيش Container موجود،
   * نجمع المكونات المناسبة داخل Container جديد.
   */
  if (containerIndex === -1) {
    const containerChildTypes = new Set([
      ACTION_ROW_TYPE,
      9,  // Section
      10, // Text Display
      12, // Media Gallery
      13, // File
      14, // Separator
    ]);

    const containerChildren: any[] = [];
    const remaining: any[] = [];

    for (const component of output) {
      if (containerChildTypes.has(component?.type)) {
        containerChildren.push(component);
      } else {
        remaining.push(component);
      }
    }

    return [
      ...remaining,
      ...splitIntoContainers([
        ...containerChildren,
        ...actionRows,
      ]),
    ];
  }

  /*
   * إضافة الأزرار والقوائم إلى آخر Container.
   * لو وصلنا للحد الأقصى، ننشئ Container إضافي.
   */
  for (const row of actionRows) {
    let container = output[containerIndex];

    if (!Array.isArray(container.components)) {
      container.components = [];
    }

    if (
      container.components.length >=
      MAX_CONTAINER_CHILDREN
    ) {
      output.push(createContainer());
      containerIndex = output.length - 1;
      container = output[containerIndex];
    }

    container.components.push(row);
  }

  return output;
}
