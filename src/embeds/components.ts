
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

  if (Array.isArray(component.components)) {
    for (const child of component.components) {
      normalizeButtonStyles(child);
    }
  }

  if (component.accessory) {
    normalizeButtonStyles(component.accessory);
  }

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

/**
 * يقسم أي Container يتجاوز الحد المسموح،
 * مع الحفاظ على خصائصه مثل اللون و spoiler.
 */
function splitExistingContainer(
  container: any,
): any[] {
  if (!Array.isArray(container.components)) {
    return [container];
  }

  if (
    container.components.length <=
    MAX_CONTAINER_CHILDREN
  ) {
    return [container];
  }

  const chunks: any[][] = [];

  for (
    let index = 0;
    index < container.components.length;
    index += MAX_CONTAINER_CHILDREN
  ) {
    chunks.push(
      container.components.slice(
        index,
        index + MAX_CONTAINER_CHILDREN,
      ),
    );
  }

  return chunks.map((children) => ({
    ...container,
    components: children,
  }));
}

function normalizeContainers(
  components: any[],
): any[] {
  return components.flatMap((component) => {
    if (component?.type !== CONTAINER_TYPE) {
      return [component];
    }

    return splitExistingContainer(component);
  });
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
   * لا يوجد Container:
   * نجمع المكونات التي يسمح Discord بوضعها
   * داخله، ثم نقسمها إلى Containers سليمة.
   */
  if (containerIndex === -1) {
    if (actionRows.length === 0) {
      return normalizeContainers(output);
    }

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
   * يوجد Container:
   * نضيف القوائم والأزرار إليه،
   * ثم نفحص جميع الـContainers ونقسم الزائد.
   */
  if (actionRows.length > 0) {
    const container = output[containerIndex];

    if (!Array.isArray(container.components)) {
      container.components = [];
    }

    container.components.push(...actionRows);
  }

  return normalizeContainers(output);
}
