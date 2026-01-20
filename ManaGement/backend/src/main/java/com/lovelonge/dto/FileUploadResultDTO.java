package com.lovelonge.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * 文件上传结果 DTO
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "文件上传结果")
public class FileUploadResultDTO {

    @Schema(description = "文件ID")
    private Long id;

    @Schema(description = "文件名")
    private String name;

    @Schema(description = "原始文件名")
    private String originalName;

    @Schema(description = "访问URL")
    private String url;

    @Schema(description = "文件大小(字节)")
    private Long size;

    @Schema(description = "文件类型")
    private String type;

    @Schema(description = "存储类型")
    private String storageType;
}
