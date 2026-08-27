import { IsString, IsOptional, IsIn, Length } from 'class-validator';

export class CreateUserDto {
  @IsString() @Length(2, 64) username: string;
  @IsString() @Length(6, 32) password: string;
  @IsOptional() @IsString() real_name?: string;
  @IsOptional() @IsString() mobile?: string;
  @IsOptional() @IsString() email?: string;
  @IsIn([0, 1, 2, 3, 4, 5]) user_type: number;
}
