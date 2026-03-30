import { DataSource } from 'typeorm';

// 用于存储当前是否已经在事务中
const TRANSACTION_KEY = '__TRANSACTION_CONTEXT__';

export function Transactional(): MethodDecorator {
  return function (
    target: object,
    propertyKey: string | symbol,
    descriptor: PropertyDescriptor,
  ) {
    const originalMethod = descriptor.value as (
      ...args: unknown[]
    ) => Promise<unknown>;

    descriptor.value = async function (
      this: Record<string, unknown>,
      ...args: unknown[]
    ): Promise<unknown> {
      // 获取数据源
      const dataSource: DataSource =
        (this.dataSource as DataSource) ||
        ((this.repository as { manager?: { connection?: DataSource } })?.manager
          ?.connection as DataSource);

      if (!dataSource) {
        throw new Error(
          'DataSource not found. Make sure to inject DataSource in your service.',
        );
      }

      // 检查是否已经在事务中（处理嵌套事务）
      if (this[TRANSACTION_KEY]) {
        // 已经在事务中，直接执行方法，不创建新事务
        return (await originalMethod.apply(this, args)) as unknown;
      }

      // 标记进入事务
      this[TRANSACTION_KEY] = true;

      try {
        // 创建新事务并执行方法
        const result = await dataSource.transaction(async (manager) => {
          // 临时替换 repository 的 manager
          const originalManagers = new Map<string, unknown>();

          // 遍历所有属性，替换 repository 的 manager
          for (const key in this) {
            const repo = this[key] as { manager?: unknown };
            if (repo?.manager) {
              originalManagers.set(key, repo.manager);
              repo.manager = manager;
            }
          }

          try {
            return (await originalMethod.apply(this, args)) as unknown;
          } finally {
            // 恢复原来的 manager
            originalManagers.forEach((originalManager, key) => {
              const repo = this[key] as { manager?: unknown };
              if (repo) {
                repo.manager = originalManager;
              }
            });
          }
        });

        return result;
      } finally {
        // 清除事务标记
        this[TRANSACTION_KEY] = false;
      }
    };

    return descriptor;
  };
}
