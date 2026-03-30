DO $$ 
DECLARE 
    -- ==========================================
    -- 在这里修改要删除的用户 ID
    -- ==========================================
    target_id CONSTANT VARCHAR := '271825469857337344';
    
    -- 内部变量
    table_rec RECORD;
    row_count INTEGER;
    
    -- 需要清理的表清单（表名, 关联列名）
    -- 顺序很重要：先删从表，最后删 users
    tables_to_clean JSONB := '[
        {"t": "game_records", "c": "game_id", "sub": "SELECT id FROM games WHERE created_by ="},
        {"t": "games", "c": "created_by"},
        {"t": "user_balance", "c": "user_id"},
        {"t": "user_fragments", "c": "user_id"},
        {"t": "user_lottery_chances", "c": "user_id"},
        {"t": "withdraw_records", "c": "user_id"},
        {"t": "user_task_progress", "c": "user_id"},
        {"t": "sign_in_records", "c": "user_id"},
        {"t": "ad_reward_records", "c": "user_id"},
        {"t": "share_records", "c": "user_id"},
        {"t": "invite_relations", "c": "inviter_id"},
        {"t": "invite_relations", "c": "invitee_id"},
        {"t": "users", "c": "id"}
    ]';
BEGIN
    RAISE NOTICE '🚀 开始清理任务 | 用户ID: %', target_id;
    RAISE NOTICE '----------------------------------------';

    -- 循环处理每一个表
    FOR table_rec IN SELECT * FROM jsonb_to_recordset(tables_to_clean) AS x(t TEXT, c TEXT, sub TEXT)
    LOOP
        -- 检查当前 schema 中是否存在该表
        IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = table_rec.t) THEN
            -- 构建动态删除语句
            IF table_rec.sub IS NOT NULL THEN
                -- 处理带子查询的特殊情况 (如 game_records)
                EXECUTE format('DELETE FROM %I WHERE %I IN (%s %L)', table_rec.t, table_rec.c, table_rec.sub, target_id);
            ELSE
                -- 处理普通关联
                EXECUTE format('DELETE FROM %I WHERE %I = %L', table_rec.t, table_rec.c, target_id);
            END IF;
            
            GET DIAGNOSTICS row_count = ROW_COUNT;
            RAISE NOTICE '表格 [%]: 已清理 % 条数据', rpad(table_rec.t, 20, ' '), row_count;
        ELSE
            RAISE NOTICE '表格 [%]: 数据库中不存在，已跳过', rpad(table_rec.t, 20, ' ');
        END IF;
    END LOOP;

    RAISE NOTICE '----------------------------------------';
    RAISE NOTICE '✅ 用户数据清理流程执行完毕！';

EXCEPTION WHEN OTHERS THEN
    RAISE EXCEPTION '❌ 执行过程中发生不可预知错误: %', SQLERRM;
END $$;