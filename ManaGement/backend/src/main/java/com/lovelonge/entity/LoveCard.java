package com.lovelonge.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * 恋爱卡片实体
 */
@Data
@TableName("love_card")
public class LoveCard {

    @TableId(type = IdType.AUTO)
    private Long id;

    /**
     * 发送者ID
     */
    private Long userId;

    /**
     * 接收者名称
     */
    private String recipientName;

    /**
     * 留言内容
     */
    private String content;

    /**
     * 卡片样式: romantic/cute/elegant/simple
     */
    private String cardStyle;

    /**
     * 背景色
     */
    private String backgroundColor;

    /**
     * 字体风格
     */
    private String fontStyle;

    /**
     * 是否匿名: 0否 1是
     */
    private Integer isAnonymous;

    /**
     * 点赞数
     */
    private Integer likeCount;

    /**
     * 浏览数
     */
    private Integer viewCount;

    /**
     * 状态: 0隐藏 1显示
     */
    private Integer status;

    @TableField(fill = FieldFill.INSERT)
    private LocalDateTime createTime;

    @TableField(fill = FieldFill.INSERT_UPDATE)
    private LocalDateTime updateTime;

    /**
     * 发送者昵称（非数据库字段）
     */
    @TableField(exist = false)
    private String senderNickname;
}
