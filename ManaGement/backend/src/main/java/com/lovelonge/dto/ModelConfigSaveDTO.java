package com.lovelonge.dto;

import lombok.Data;

/**
 * 模型配置保存DTO
 */
@Data
public class ModelConfigSaveDTO {
    /**
     * 文本生成模型
     */
    private String textModel;

    /**
     * 图片生成模型
     */
    private String imageModel;
}
